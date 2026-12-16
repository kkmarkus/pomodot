import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarTarefasRepositorio } from '../../backend/dados/tarefasRepositorio';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { acompanhamentoDoFoco, avisosDeFim } from '../../backend/regras/avisos';
import { lembretesDeTarefas } from '../../backend/regras/lembretes';
import { fimDoDia, inicioDoDia } from '../../backend/regras/pomodoro';
import {
  agendarAvisosDeFim,
  agendarLembretes,
  configurarNotificacoes,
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
    sincronizarLembretesRef.current();
  }, [pathname]);
  useEffect(() => {
    ajustesRef.current = ajustes;
    definirSomComAppAberto(ajustes.somAoTerminar);
    sincronizarLembretesRef.current();
  }, [ajustes]);

  useEffect(() => {
    const repo = criarSessoesRepositorio(banco);
    let vivo = true;
    let ocupado = false;
    let repetir = false; // chegou um pedido com uma consulta em andamento: roda de novo ao terminar
    let assinatura = '';
    let assinaturaDoAcompanhamento = '';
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
        const nova = JSON.stringify(lembretes.map((l) => [l.id, l.quandoMs, l.titulo, l.corpo]));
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
        const doDia = ativa && ativa.fase === 'foco' ? await repo.listarEntre(inicioDoDia(agora), fimDoDia(agora)) : [];
        if (!vivo) return;
        // Fora da tela do Foco = em outra tela ou com o app em segundo plano.
        const fora = !naTelaDoFocoRef.current || AppState.currentState !== 'active';
        const acompanhamento = acompanhamentoDoFoco(ativa, ajustesRef.current, fora);
        const assinaturaAcomp = JSON.stringify(acompanhamento);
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
        const avisos = avisosDeFim(ativa, doDia, ajustesRef.current, Date.now());
        const nova = JSON.stringify([avisos.map((a) => [a.id, a.quandoMs]), ajustesRef.current.vibracao]);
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
    const abrir = (resposta: Notifications.NotificationResponse | null) => {
      const url = resposta?.notification.request.content.data?.url;
      if (typeof url !== 'string') return;
      // Numa abertura a frio a mesma resposta pode chegar pela consulta e pelo listener.
      const marca = `${resposta?.notification.request.identifier}@${resposta?.notification.date}`;
      if (marca === ultimaAberta) return;
      ultimaAberta = marca;
      router.navigate(url as never);
      void Notifications.clearLastNotificationResponseAsync();
    };
    void Notifications.getLastNotificationResponseAsync().then(abrir, (erro: unknown) => console.error(erro));
    const inscricao = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => inscricao.remove();
  }, []);

  return null;
}
