// Notificações locais do app: canais, permissões e agendamento. Não decide QUANDO avisar (isso é de
// regras/avisos); só entrega ao sistema o que a regra mandou. Android é o único alvo.
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import Contagem from '../../modules/pomodot-contagem';

import type { LembreteDeTarefa } from '../regras/lembretes';
import { PREFIXO_DO_LEMBRETE } from '../regras/lembretes';
import { IDS_DOS_AVISOS_DE_FIM, type Acompanhamento, type AvisoDeFim } from '../regras/avisos';

// Canal de um aviso é imutável depois de criado, então vibrar ou não são dois canais.
// O padrão de vibração fica gravado no canal ao criá-lo: para mudar o padrão, o id muda (v3) e os canais
// antigos são apagados em prepararCanais.
export const CANAL_COM_VIBRACAO = 'fim_de_fase_v3';
export const CANAL_SEM_VIBRACAO = 'fim_de_fase_sem_vibracao';
export const CANAL_LEMBRETE = 'lembrete_de_tarefa_v2';
export const CANAL_ACOMPANHAMENTO = 'acompanhamento';
// O acompanhamento usa o identificador do primeiro aviso de fim: o Android usa o identificador como "tag" da
// notificação, então quando o aviso de fim chega ele SUBSTITUI o acompanhamento na bandeja, em vez de
// deixar "Foco até 10:25" velho ao lado de "Foco terminou". Mostrar já (sem hora) não entra na lista de
// agendadas, então não cancela nem atrapalha o aviso agendado com o mesmo id.
const ID_DO_ACOMPANHAMENTO = IDS_DOS_AVISOS_DE_FIM[0];
const CANAIS_ANTIGOS = ['fim_de_fase', 'fim_de_fase_v2', 'lembrete_de_tarefa'];
// Dois toques longos: dois de 400 ms mal se percebiam no bolso, e três de 700 ms ficaram compridos demais.
export const PADRAO_DE_VIBRACAO = [0, 700, 250, 700];

// Com o app aberto o aviso é o som (GatilhoDoSom): a notificação não aparece por cima. Se o som estiver
// desligado, a notificação aparece mesmo com o app aberto, para o aviso não se perder.
let somTocaComAppAberto = true;
// O botão de teste do painel de desenvolvimento precisa ver a notificação com o app aberto.
let exibirAteMs = 0;
export const definirSomComAppAberto = (liga: boolean): void => {
  somTocaComAppAberto = liga;
};

export function configurarNotificacoes(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notificacao) => {
      // Só o aviso de fim de fase é trocado pelo som. Com `shouldShowBanner` falso o Android NÃO posta a
      // notificação (não fica nem na bandeja), então lembrete de tarefa e acompanhamento nunca podem cair aqui.
      const ehAvisoDeFim = (IDS_DOS_AVISOS_DE_FIM as readonly string[]).includes(notificacao.request.identifier);
      const silenciar = ehAvisoDeFim && AppState.currentState === 'active' && somTocaComAppAberto && Date.now() > exibirAteMs;
      return { shouldShowBanner: !silenciar, shouldShowList: !silenciar, shouldPlaySound: !silenciar, shouldSetBadge: false };
    },
  });
}

// O Android 13 só mostra o pedido de permissão depois que existe um canal, então o canal vem antes.
// Falhar aqui (como no Expo Go) não pode derrubar o app: sem canal, só não há notificação.
export async function prepararCanais(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    for (const id of CANAIS_ANTIGOS) await Notifications.deleteNotificationChannelAsync(id);
    await Notifications.setNotificationChannelAsync(CANAL_COM_VIBRACAO, {
      name: 'Fim de foco e de pausa',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: PADRAO_DE_VIBRACAO,
      enableVibrate: true,
    });
    await Notifications.setNotificationChannelAsync(CANAL_SEM_VIBRACAO, {
      name: 'Fim de foco e de pausa (sem vibração)',
      importance: Notifications.AndroidImportance.HIGH,
      enableVibrate: false,
    });
    await Notifications.setNotificationChannelAsync(CANAL_LEMBRETE, {
      name: 'Lembrete na hora da tarefa',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: PADRAO_DE_VIBRACAO,
      enableVibrate: true,
    });
    await Notifications.setNotificationChannelAsync(CANAL_ACOMPANHAMENTO, {
      name: 'Foco em andamento',
      importance: Notifications.AndroidImportance.LOW, // sem som nem vibração
      enableVibrate: false,
    });
    return true;
  } catch (erro) {
    console.error(erro);
    return false;
  }
}

export async function notificacoesPermitidas(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function pedirPermissaoDeNotificar(): Promise<boolean> {
  if (!(await prepararCanais())) return false;
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Sem a permissão de alarme exato o Android atrasa o aviso em minutos. O pedido abre as configurações
// do sistema, onde a pessoa libera "Alarmes e lembretes".
export async function alarmeExatoLiberado(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

export async function pedirAlarmeExato(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

// Mostra (ou troca) a notificação de acompanhamento; `null` a tira. Com o módulo nativo ela tem um cronômetro
// regressivo que o Android atualiza sozinho. Sem ele (Expo Go, build antigo) ou se ele recusar, sai a
// notificação comum, com a hora do fim no texto. Das duas formas o identificador é o mesmo, então mostrar de
// novo substitui a anterior.
export async function mostrarAcompanhamento(texto: Acompanhamento | null): Promise<void> {
  if (texto === null) {
    await Notifications.dismissNotificationAsync(ID_DO_ACOMPANHAMENTO);
    return;
  }
  if (Platform.OS === 'android' && Contagem) {
    try {
      if (Contagem.mostrar(ID_DO_ACOMPANHAMENTO, CANAL_ACOMPANHAMENTO, texto.titulo, texto.corpo, texto.fimMs ?? 0, 'pomodot://foco')) return;
    } catch (erro) {
      registrarFalha(erro); // e segue para a notificação comum
    }
  }
  await Notifications.scheduleNotificationAsync({
    identifier: ID_DO_ACOMPANHAMENTO,
    content: { title: texto.titulo, body: texto.corpo, data: { url: '/foco' }, sound: false },
    trigger: Platform.OS === 'android' ? { channelId: CANAL_ACOMPANHAMENTO } : null,
  });
}

// Troca os lembretes de tarefa agendados pelos dados: cancela os que sobraram (tarefa concluída,
// editada ou excluída) e agenda de novo os que valem. Lista vazia cancela todos.
export async function agendarLembretes(lembretes: LembreteDeTarefa[]): Promise<void> {
  const agendadas = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    agendadas
      .filter((n) => n.identifier.startsWith(PREFIXO_DO_LEMBRETE))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const l of lembretes) {
    await Notifications.scheduleNotificationAsync({
      identifier: l.id,
      content: { title: l.titulo, body: l.corpo, data: { url: `/lembrete?tarefaId=${l.tarefaId}` } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: l.quandoMs, channelId: CANAL_LEMBRETE },
    });
  }
}

// Troca o que estiver agendado pelos avisos dados. Lista vazia cancela tudo.
export async function agendarAvisosDeFim(avisos: AvisoDeFim[], vibrar: boolean): Promise<void> {
  await Promise.all(IDS_DOS_AVISOS_DE_FIM.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  for (const aviso of avisos) {
    await Notifications.scheduleNotificationAsync({
      identifier: aviso.id,
      content: { title: aviso.titulo, body: aviso.corpo, data: { url: '/foco' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: aviso.quandoMs,
        channelId: vibrar ? CANAL_COM_VIBRACAO : CANAL_SEM_VIBRACAO,
      },
    });
  }
}

// ---- Diagnóstico e teste (usados pelo painel de desenvolvimento) ----

// A última falha ao agendar ou pedir permissão. Num APK não há console, e "não chegou" não diz por quê.
let ultimaFalha: string | null = null;
export const registrarFalha = (erro: unknown): void => {
  ultimaFalha = `${new Date().toLocaleTimeString('pt-BR')} ${String((erro as { message?: unknown })?.message ?? erro)}`;
  console.error(erro);
};

// Uma notificação já, sem agendar: mostra se o canal, o ícone e a permissão estão certos.
export async function notificarAgora(): Promise<void> {
  exibirAteMs = Date.now() + 5000;
  await prepararCanais();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Teste do Pomodot', body: 'Notificação imediata.', data: { url: '/foco' } },
    trigger: Platform.OS === 'android' ? { channelId: CANAL_COM_VIBRACAO } : null,
  });
}

// Agendada de verdade, para sair do app e bloquear a tela: é o caminho do aviso de fim de foco.
export async function agendarTeste(segundos: number, vibrar: boolean): Promise<void> {
  await prepararCanais();
  await Notifications.scheduleNotificationAsync({
    identifier: 'teste',
    content: { title: 'Teste agendado', body: `Marcada para ${segundos} s depois.`, data: { url: '/foco' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: Date.now() + segundos * 1000,
      channelId: vibrar ? CANAL_COM_VIBRACAO : CANAL_SEM_VIBRACAO,
    },
  });
}

// Um lembrete de tarefa daqui a poucos segundos, com outro id para o reagendamento automático não cancelá-lo.
export async function agendarLembreteDeTeste(tarefaId: number, titulo: string, corpo: string, segundos: number): Promise<void> {
  await prepararCanais();
  await Notifications.scheduleNotificationAsync({
    identifier: 'testeLembrete',
    content: { title: titulo, body: corpo, data: { url: `/lembrete?tarefaId=${tarefaId}` } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: Date.now() + segundos * 1000, channelId: CANAL_LEMBRETE },
  });
}

export async function diagnosticar(): Promise<string> {
  const linhas: string[] = [];
  const tentar = async (nome: string, f: () => Promise<string>) => {
    try {
      linhas.push(`${nome}: ${await f()}`);
    } catch (erro) {
      linhas.push(`${nome}: ERRO ${String((erro as { message?: unknown })?.message ?? erro)}`);
    }
  };
  await tentar('Notificar', async () => {
    const p = await Notifications.getPermissionsAsync();
    return `${p.granted ? 'liberado' : 'NEGADO'} (status ${p.status}, pode pedir: ${p.canAskAgain})`;
  });
  await tentar('Alarme exato', async () => ((await alarmeExatoLiberado()) ? 'liberado' : 'NEGADO (aviso pode atrasar)'));
  await tentar('Canais', async () => {
    const canais = await Notifications.getNotificationChannelsAsync();
    return canais.map((c) => `${c.id}`).join(', ') || 'nenhum';
  });
  await tentar('Agendadas', async () => {
    const agendadas = await Notifications.getAllScheduledNotificationsAsync();
    if (agendadas.length === 0) return 'nenhuma';
    return agendadas
      .map((n) => {
        const t = n.trigger as { value?: number; date?: number } | null;
        const quando = t?.value ?? t?.date;
        return `${n.identifier} às ${quando ? new Date(quando).toLocaleTimeString('pt-BR') : '?'}`;
      })
      .join('; ');
  });
  linhas.push(`Última falha: ${ultimaFalha ?? 'nenhuma'}`);
  return linhas.join('\n');
}
