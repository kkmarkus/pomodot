import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { avisosDeFim } from '../../backend/regras/avisos';
import { fimDoDia, inicioDoDia } from '../../backend/regras/pomodoro';
import {
  agendarAvisosDeFim,
  configurarNotificacoes,
  definirSomComAppAberto,
  notificacoesPermitidas,
  pedirPermissaoDeNotificar,
  prepararCanais,
  registrarFalha,
} from '../../backend/servicos/notificacoes';

const CONSULTA_A_CADA_MS = 1000;

configurarNotificacoes();

// Fica na raiz do app. Mantém agendadas as notificações de fim de fase da sessão ativa: refaz o
// agendamento quando a sessão muda (iniciar, pausar, retomar, encerrar) e cancela quando não há o que
// avisar. Reagendar só quando a lista muda evita mexer no sistema a cada segundo. O horário vem do
// banco, como no som. Tocar na notificação abre o Foco.
export function GatilhoDosAvisos() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const ajustesRef = useRef(ajustes);
  useEffect(() => {
    ajustesRef.current = ajustes;
    definirSomComAppAberto(ajustes.somAoTerminar);
  }, [ajustes]);

  useEffect(() => {
    const repo = criarSessoesRepositorio(banco);
    let vivo = true;
    let ocupado = false;
    let assinatura = '';
    let jaPediuPermissao = false;
    let consulta: ReturnType<typeof setInterval> | null = null;

    const verificar = async () => {
      if (ocupado) return;
      ocupado = true;
      try {
        const agora = new Date();
        const ativa = await repo.buscarAtiva();
        const doDia = ativa && ativa.fase === 'foco' ? await repo.listarEntre(inicioDoDia(agora), fimDoDia(agora)) : [];
        if (!vivo) return;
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
      }
    };

    const comecar = () => {
      if (consulta) return;
      void verificar();
      consulta = setInterval(() => void verificar(), CONSULTA_A_CADA_MS);
    };
    const parar = () => {
      if (consulta) clearInterval(consulta);
      consulta = null;
    };

    void prepararCanais().then((ok) => ok || registrarFalha('canais não criados'));
    if (AppState.currentState === 'active') comecar();
    const inscricao = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') return comecar();
      void verificar(); // última conferência antes de o app dormir
      parar();
    });

    return () => {
      vivo = false;
      inscricao.remove();
      parar();
    };
  }, [banco]);

  useEffect(() => {
    const abrir = (resposta: Notifications.NotificationResponse | null) => {
      const url = resposta?.notification.request.content.data?.url;
      if (typeof url !== 'string') return;
      router.navigate(url as never);
      void Notifications.clearLastNotificationResponseAsync();
    };
    void Notifications.getLastNotificationResponseAsync().then(abrir, (erro: unknown) => console.error(erro));
    const inscricao = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => inscricao.remove();
  }, []);

  return null;
}
