import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarTarefasRepositorio } from '../../backend/dados/tarefasRepositorio';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { acompanhamentoDoFoco, avisosDeFim } from '../../backend/regras/avisos';
import { corDaPaleta } from '../tema/paletas';
import { lembretesDeTarefas } from '../../backend/regras/lembretes';
import { fimDoDia, inicioDoDia } from '../../backend/regras/pomodoro';
import {
  agendarAvisosDeFim,
  agendarLembretes,
  configurarNotificacoes,
  definirCorDeDestaque,
  definirNaTelaDoFoco,
  definirSomComAppAberto,
  mostrarAcompanhamento,
  notificacoesPermitidas,
  pedirPermissaoDeNotificar,
  prepararCanais,
  registrarFalha,
} from '../../backend/servicos/notificacoes';

const CONSULTA_A_CADA_MS = 1000;
// Tarefas mudam raramente: reler a lista a cada segundo seria desperdício. Além deste intervalo, ela é relida
// ao trocar de tela (quem editou acabou de sair da edição) e ao ir para segundo plano.
const LEMBRETES_A_CADA_MS = 20_000;

configurarNotificacoes();

// Fica na raiz do app. Mantém agendadas as notificações de fim de fase da sessão ativa: refaz o
// agendamento quando a sessão muda (iniciar, pausar, retomar, encerrar) e cancela quando não há o que
// avisar. Reagendar só quando a lista muda evita mexer no sistema a cada segundo. O horário vem do
// banco, como no som. Tocar na notificação abre o Foco.
export function GatilhoDosAvisos() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const ajustesRef = useRef(ajustes);
  const naTelaDoFocoRef = useRef(false);
  const sincronizarLembretesRef = useRef<() => void>(() => undefined);
  const pathname = usePathname();
  useEffect(() => {
    naTelaDoFocoRef.current = pathname === '/foco';
    definirNaTelaDoFoco(pathname === '/foco');
    sincronizarLembretesRef.current();
  }, [pathname]);
  useEffect(() => {
    ajustesRef.current = ajustes;
    definirSomComAppAberto(ajustes.somAoTerminar);
    definirCorDeDestaque(corDaPaleta(ajustes.corDeDestaque));
    sincronizarLembretesRef.current();
  }, [ajustes]);

  useEffect(() => {
    const repo = criarSessoesRepositorio(banco);
    let vivo = true;
    let ocupado = false;
    let repetir = false; // chegou um pedido com uma consulta em andamento: roda de novo ao terminar
    let assinatura = '';
    let assinaturaDoAcompanhamento = '';
    const tarefas = criarTarefasRepositorio(banco);
    // O título entra nos textos. Relido a cada 20 s no máximo: renomear a tarefa chega aos avisos em instantes.
    let titulo: { tarefaId: number; texto: string | null; lidoEm: number } | null = null;
    const tituloDaTarefa = async (tarefaId: number): Promise<string | null> => {
      if (titulo && titulo.tarefaId === tarefaId && Date.now() - titulo.lidoEm < LEMBRETES_A_CADA_MS) return titulo.texto;
      const t = await tarefas.buscarPorId(tarefaId);
      titulo = { tarefaId, texto: t?.titulo ?? null, lidoEm: Date.now() };
      return titulo.texto;
    };
    let jaPediuPermissao = false;
    let consulta: ReturnType<typeof setInterval> | null = null;
    let tarefasTimer: ReturnType<typeof setInterval> | null = null;
    let assinaturaDosLembretes = '';
    let sincronizando = false;
    let repetirSincronia = false;

    const sincronizarLembretes = async () => {
      if (sincronizando) {
        repetirSincronia = true; // a lista que a consulta em andamento leu pode já estar velha
        return;
      }
      sincronizando = true;
      try {
        const tarefas = await criarTarefasRepositorio(banco).listar();
        if (!vivo) return;
        const lembretes = lembretesDeTarefas(tarefas, ajustesRef.current, Date.now());
        const nova = JSON.stringify([lembretes.map((l) => [l.id, l.quandoMs, l.titulo, l.corpo, l.categoria]), ajustesRef.current.corDeDestaque]);
        if (nova === assinaturaDosLembretes) return;
        if (lembretes.length > 0 && !(await notificacoesPermitidas())) return; // pedir fica com o primeiro foco e os Ajustes
        await agendarLembretes(lembretes);
        assinaturaDosLembretes = nova;
      } catch (erro) {
        registrarFalha(erro);
      } finally {
        sincronizando = false;
        if (repetirSincronia) {
          repetirSincronia = false;
          void sincronizarLembretes();
        }
      }
    };
    sincronizarLembretesRef.current = () => void sincronizarLembretes();

    const verificar = async () => {
      if (ocupado) {
        repetir = true; // ex.: a última conferência antes de o app ir para segundo plano não pode se perder
        return;
      }
      ocupado = true;
      try {
        const agora = new Date();
        const ativa = await repo.buscarAtiva();
        const doDia = ativa ? await repo.listarEntre(inicioDoDia(agora), fimDoDia(agora)) : [];
        const nomeDaTarefa = ativa ? await tituloDaTarefa(ativa.tarefaId) : null;
        if (!vivo) return;
        // Fora da tela do Foco = em outra tela ou com o app em segundo plano.
        const fora = !naTelaDoFocoRef.current || AppState.currentState !== 'active';
        const acompanhamento = acompanhamentoDoFoco(ativa, doDia, ajustesRef.current, fora, nomeDaTarefa);
        const assinaturaAcomp = JSON.stringify([acompanhamento, ajustesRef.current.corDeDestaque]);
        if (assinaturaAcomp !== assinaturaDoAcompanhamento) {
          // À parte: se o acompanhamento falhar, o aviso de fim de fase abaixo precisa ser agendado igual.
          try {
            if (await notificacoesPermitidas()) {
              await mostrarAcompanhamento(acompanhamento);
              assinaturaDoAcompanhamento = assinaturaAcomp;
            }
          } catch (erro) {
            registrarFalha(erro);
          }
        }
        const avisos = avisosDeFim(ativa, doDia, ajustesRef.current, Date.now(), nomeDaTarefa);
        const nova = JSON.stringify([avisos.map((a) => [a.id, a.quandoMs, a.titulo, a.corpo]), ajustesRef.current.vibracao, ajustesRef.current.corDeDestaque]);
        if (nova === assinatura) return;
        if (avisos.length > 0 && !(await notificacoesPermitidas())) {
          // Pede uma vez por abertura do app, no primeiro foco: é quando a pessoa entende para que serve.
          if (jaPediuPermissao || !(await pedirPermissaoDeNotificar())) {
            jaPediuPermissao = true;
            return;
          }
          jaPediuPermissao = true;
        }
        await agendarAvisosDeFim(avisos, ajustesRef.current.vibracao);
        assinatura = nova;
      } catch (erro) {
        registrarFalha(erro);
      } finally {
        ocupado = false;
        if (repetir) {
          repetir = false;
          void verificar();
        }
      }
    };

    const comecar = () => {
      if (consulta) return;
      void verificar();
      void sincronizarLembretes();
      tarefasTimer = setInterval(() => void sincronizarLembretes(), LEMBRETES_A_CADA_MS);
      consulta = setInterval(() => void verificar(), CONSULTA_A_CADA_MS);
    };
    const parar = () => {
      if (consulta) clearInterval(consulta);
      consulta = null;
      if (tarefasTimer) clearInterval(tarefasTimer);
      tarefasTimer = null;
    };

    void prepararCanais().then((ok) => ok || registrarFalha('canais não criados'));
    if (AppState.currentState === 'active') comecar();
    const inscricao = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') return comecar();
      void verificar(); // última conferência antes de o app dormir
      void sincronizarLembretes();
      parar();
    });

    return () => {
      vivo = false;
      sincronizarLembretesRef.current = () => undefined;
      inscricao.remove();
      parar();
    };
  }, [banco]);

  useEffect(() => {
    let ultimaAberta = '';

    // Tocar no corpo da notificação só abre a tela. Tocar num BOTÃO abre a tela com a ação nos parâmetros, e
    // quem age é a própria tela, como se a pessoa apertasse o botão que ela mostra: assim a ação passa pela
    // fila e pelas conferências dela (a sessão ainda é aquela? o botão está visível?) e uma notificação velha
    // não age sobre o que está rodando agora. Nunca mandamos `tarefaId` ao Foco: lá ele começaria um foco novo.
    const abrir = (resposta: Notifications.NotificationResponse | null) => {
      const dados = resposta?.notification.request.content.data;
      const url = dados?.url;
      if (!resposta || typeof url !== 'string') return;
      // Numa abertura a frio a mesma resposta pode chegar pela consulta e pelo listener.
      const marca = `${resposta.notification.request.identifier}@${resposta.notification.date}@${resposta.actionIdentifier}`;
      if (marca === ultimaAberta) return;
      ultimaAberta = marca;
      void Notifications.clearLastNotificationResponseAsync();

      if (resposta.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
        router.navigate(url as never);
        return;
      }
      // Botões não somem a notificação da bandeja sozinhos: tira, para não ficar um botão velho à mostra.
      void Notifications.dismissNotificationAsync(resposta.notification.request.identifier);
      const n = String(Date.now()); // cada toque é único, mesmo repetindo a mesma ação
      if (url.startsWith('/lembrete')) {
        router.navigate({ pathname: '/lembrete', params: { tarefaId: String(dados?.tarefaId ?? ''), acao: resposta.actionIdentifier, n } });
      } else {
        router.navigate({
          pathname: '/foco',
          params: {
            acao: resposta.actionIdentifier,
            sessaoId: String(dados?.sessaoId ?? ''),
            deTarefa: String(dados?.tarefaId ?? ''), // outro nome: `tarefaId` faria o Foco começar um foco novo
            n,
          },
        });
      }
    };

    void Notifications.getLastNotificationResponseAsync().then(abrir, (erro: unknown) => console.error(erro));
    const inscricao = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => inscricao.remove();
  }, []);

  return null;
}
