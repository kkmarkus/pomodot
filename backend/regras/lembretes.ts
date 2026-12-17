// Lembretes na hora da tarefa: quais notificações agendar. Só contas, o agendamento fica em
// servicos/notificacoes. Tarefa recorrente não precisa de conta própria: ao concluir, o banco cria a
// próxima ocorrência como outra tarefa, e ela entra aqui na vez dela.
import type { Tarefa } from '../dados/tarefasRepositorio';
import { deIso } from '../utils/datas';
import type { Ajustes } from './ajustes';

export interface LembreteDeTarefa {
  id: string; // `tarefa<id>`: agendar de novo com o mesmo id substitui o anterior
  tarefaId: number;
  quandoMs: number;
  titulo: string;
  corpo: string;
  // Quais botões a notificação leva (tarefa de foco x lembrete de 0 pomodoros). `lembreteGrupo`: várias tarefas
  // na mesma hora numa só notificação, sem botões (cada botão agiria sobre uma tarefa só).
  categoria: 'lembreteFoco' | 'lembreteSimples' | 'lembreteGrupo';
  tarefaIds: number[];
}

export const PREFIXO_DO_LEMBRETE = 'tarefa';
// O sistema guarda cada alarme; os mais próximos bastam, e o resto entra quando o app reagendar.
export const MAXIMO_DE_LEMBRETES = 40;
// Linhas de tarefa que cabem na notificação aberta; as demais viram "e mais N".
export const MAXIMO_DE_LINHAS_DO_GRUPO = 5;

// Horário de parede da tarefa, no fuso do aparelho.
export function instanteDoPrazo(prazoData: string, prazoHora: string): number {
  const { ano, mes, dia } = deIso(prazoData);
  const [h, m] = prazoHora.split(':').map(Number);
  return new Date(ano, mes - 1, dia, h, m, 0, 0).getTime();
}

// Uma tarefa com data malformada (um backup antigo, por exemplo) não pode derrubar os lembretes das outras.
function instanteSeguro(prazoData: string, prazoHora: string): number {
  try {
    return instanteDoPrazo(prazoData, prazoHora);
  } catch {
    return NaN;
  }
}

function corpoDaTarefa(t: Tarefa): string {
  return t.estimativa === 0 ? 'Lembrete de hoje' : `Hora de começar · ${t.estimativa} ${t.estimativa === 1 ? 'pomodoro' : 'pomodoros'}`;
}

const horaDe = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// Tarefas na mesma hora chegam juntas: uma notificação só, com uma linha por tarefa ("Pagar a luz"). Sozinha, a
// tarefa tem o lembrete de sempre, com os botões dela.
function lembreteDoGrupo(grupo: Tarefa[], quandoMs: number): LembreteDeTarefa {
  if (grupo.length === 1) {
    const t = grupo[0];
    return {
      id: `${PREFIXO_DO_LEMBRETE}${t.id}`,
      tarefaId: t.id,
      tarefaIds: [t.id],
      quandoMs,
      titulo: t.titulo,
      corpo: corpoDaTarefa(t),
      categoria: t.estimativa === 0 ? 'lembreteSimples' : 'lembreteFoco',
    };
  }
  const linhas = grupo.slice(0, MAXIMO_DE_LINHAS_DO_GRUPO).map((t) => `• ${t.titulo}`);
  if (grupo.length > MAXIMO_DE_LINHAS_DO_GRUPO) linhas.push(`e mais ${grupo.length - MAXIMO_DE_LINHAS_DO_GRUPO}`);
  return {
    id: `${PREFIXO_DO_LEMBRETE}${grupo.map((t) => t.id).join('-')}`,
    tarefaId: grupo[0].id,
    tarefaIds: grupo.map((t) => t.id),
    quandoMs,
    titulo: `${grupo.length} tarefas às ${horaDe(quandoMs)}`,
    corpo: linhas.join('\n'),
    categoria: 'lembreteGrupo',
  };
}

export function lembretesDeTarefas(tarefas: Tarefa[], ajustes: Ajustes, agoraMs: number): LembreteDeTarefa[] {
  if (!ajustes.notificacoes) return [];
  const porHora = new Map<number, Tarefa[]>();
  tarefas
    .filter((t) => t.concluidaEm === null && t.excluidaEm === null && t.prazoData !== null && t.prazoHora !== null)
    .map((t) => ({ t, quandoMs: instanteSeguro(t.prazoData!, t.prazoHora!) }))
    .filter(({ quandoMs }) => quandoMs > agoraMs + 1000) // NaN (data ruim) também cai fora
    .sort((a, b) => a.quandoMs - b.quandoMs || a.t.id - b.t.id)
    .forEach(({ t, quandoMs }) => porHora.set(quandoMs, [...(porHora.get(quandoMs) ?? []), t]));
  return [...porHora.entries()].slice(0, MAXIMO_DE_LEMBRETES).map(([quandoMs, grupo]) => lembreteDoGrupo(grupo, quandoMs));
}
