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
  categoria: 'lembreteFoco' | 'lembreteSimples'; // quais botões a notificação leva (tarefa de foco x lembrete de 0 pomodoros)
}

export const PREFIXO_DO_LEMBRETE = 'tarefa';
// O sistema guarda cada alarme; os mais próximos bastam, e o resto entra quando o app reagendar.
export const MAXIMO_DE_LEMBRETES = 40;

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

export function lembretesDeTarefas(tarefas: Tarefa[], ajustes: Ajustes, agoraMs: number): LembreteDeTarefa[] {
  if (!ajustes.notificacoes) return [];
  return tarefas
    .filter((t) => t.concluidaEm === null && t.excluidaEm === null && t.prazoData !== null && t.prazoHora !== null)
    .map((t) => ({ t, quandoMs: instanteSeguro(t.prazoData!, t.prazoHora!) }))
    .filter(({ quandoMs }) => quandoMs > agoraMs + 1000) // NaN (data ruim) também cai fora
    .sort((a, b) => a.quandoMs - b.quandoMs)
    .slice(0, MAXIMO_DE_LEMBRETES)
    .map(({ t, quandoMs }) => ({
      id: `${PREFIXO_DO_LEMBRETE}${t.id}`,
      tarefaId: t.id,
      quandoMs,
      titulo: t.titulo,
      corpo: t.estimativa === 0 ? 'Lembrete de hoje' : `Hora de começar · ${t.estimativa} ${t.estimativa === 1 ? 'pomodoro' : 'pomodoros'}`,
      categoria: t.estimativa === 0 ? 'lembreteSimples' : 'lembreteFoco',
    }));
}
