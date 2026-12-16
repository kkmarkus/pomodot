import { useEffect, useRef } from 'react';
import { AppState, Vibration } from 'react-native';
import { setAudioModeAsync } from 'expo-audio';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { fimDoDia, inicioDoDia } from '../../backend/regras/pomodoro';
import { aindaVale, esperaAteOFim, proximoSom } from '../../backend/regras/som';
import { PADRAO_DE_VIBRACAO } from '../../backend/servicos/notificacoes';
import { useSomDeFimDeFase } from '../hooks/useSomDeFimDeFase';

const CONSULTA_A_CADA_MS = 1000;
// Se a sessão some da consulta pouco antes do fim, é o próprio fim (o Foco fecha a sessão no
// segundo certo): o aviso agendado continua valendo.
const FOLGA_DO_FIM_MS = 2000;

// Fica na raiz do app. Agenda UM temporizador para o fim previsto da sessão ativa e o refaz
// quando a sessão muda (pausa, retomada, encerrar). Toca só com o app aberto: em segundo plano o
// aviso ficará com as notificações. O horário vem do banco, então nada aqui conta segundos.
export function GatilhoDoSom() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const { tocar } = useSomDeFimDeFase();
  const tocarRef = useRef(tocar);
  const ultimoTocadoRef = useRef<number | null>(null); // sobrevive a mudanças de ajuste
  useEffect(() => {
    tocarRef.current = tocar; // o temporizador sempre chama o player atual
  });

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: false }).catch(
      (erro: unknown) => console.error(erro),
    );
  }, []);

  useEffect(() => {
    if (!ajustes.somAoTerminar) return;
    const repo = criarSessoesRepositorio(banco);
    let vivo = true;
    let alvo: number | null = null; // o fim agendado
    let temporizador: ReturnType<typeof setTimeout> | null = null;
    let consulta: ReturnType<typeof setInterval> | null = null;

    const cancelar = () => {
      if (temporizador) clearTimeout(temporizador);
      temporizador = null;
      alvo = null;
    };

    const disparar = (fim: number) => {
      temporizador = null;
      alvo = null;
      if (AppState.currentState !== 'active') return; // volta a tentar quando o app voltar
      if (aindaVale(fim, Date.now())) {
        tocarRef.current();
        if (ajustes.vibracao) Vibration.vibrate(PADRAO_DE_VIBRACAO);
      }
      ultimoTocadoRef.current = fim; // tocou, ou passou tanto da hora que não vale mais
    };

    const agendar = (fim: number) => {
      if (alvo === fim) return;
      cancelar();
      alvo = fim;
      temporizador = setTimeout(() => disparar(fim), esperaAteOFim(fim, Date.now()));
    };

    const verificar = async () => {
      try {
        const agora = new Date();
        const ativa = await repo.buscarAtiva();
        const precisaDoDia = ativa !== null && ativa.fase === 'foco' && ajustes.pausaAutomatica;
        const doDia = precisaDoDia ? await repo.listarEntre(inicioDoDia(agora), fimDoDia(agora)) : [];
        if (!vivo) return;
        const proximo = proximoSom(ativa, doDia, ajustes, Date.now(), ultimoTocadoRef.current);
        if (proximo !== null) return agendar(proximo);
        // Nada a avisar. Sessão que sumiu pouco antes do fim agendado: deixa o aviso tocar.
        if (alvo !== null && ativa === null && Math.abs(alvo - Date.now()) <= FOLGA_DO_FIM_MS) return;
        cancelar();
      } catch (erro) {
        console.error(erro);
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

    if (AppState.currentState === 'active') comecar();
    const inscricao = AppState.addEventListener('change', (estado) => (estado === 'active' ? comecar() : parar()));

    return () => {
      vivo = false;
      inscricao.remove();
      parar();
      cancelar();
    };
  }, [banco, ajustes]);

  return null;
}
