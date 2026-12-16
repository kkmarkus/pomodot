// Notificações locais do app: canais, permissões e agendamento. Não decide QUANDO avisar (isso é de
// regras/avisos); só entrega ao sistema o que a regra mandou. Android é o único alvo.
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { IDS_DOS_AVISOS_DE_FIM, type AvisoDeFim } from '../regras/avisos';

// Canal de um aviso é imutável depois de criado, então vibrar ou não são dois canais.
export const CANAL_COM_VIBRACAO = 'fim_de_fase';
export const CANAL_SEM_VIBRACAO = 'fim_de_fase_sem_vibracao';

// Com o app aberto o aviso é o som (GatilhoDoSom): a notificação não aparece por cima. Se o som estiver
// desligado, a notificação aparece mesmo com o app aberto, para o aviso não se perder.
let somTocaComAppAberto = true;
export const definirSomComAppAberto = (liga: boolean): void => {
  somTocaComAppAberto = liga;
};

export function configurarNotificacoes(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      const silenciar = AppState.currentState === 'active' && somTocaComAppAberto;
      return { shouldShowBanner: !silenciar, shouldShowList: !silenciar, shouldPlaySound: !silenciar, shouldSetBadge: false };
    },
  });
}

// O Android 13 só mostra o pedido de permissão depois que existe um canal, então o canal vem antes.
// Falhar aqui (como no Expo Go) não pode derrubar o app: sem canal, só não há notificação.
export async function prepararCanais(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    await Notifications.setNotificationChannelAsync(CANAL_COM_VIBRACAO, {
      name: 'Fim de foco e de pausa',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
    });
    await Notifications.setNotificationChannelAsync(CANAL_SEM_VIBRACAO, {
      name: 'Fim de foco e de pausa (sem vibração)',
      importance: Notifications.AndroidImportance.HIGH,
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
