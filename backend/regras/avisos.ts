// Os avisos de fim de fase que viram notificação com o app fechado. Só contas: o agendamento fica em
// servicos/notificacoes. Tudo em milissegundos de relógio (Date.now()).
import type { Sessao } from '../dados/sessoesRepositorio';
import type { Ajustes } from './ajustes';
import { duracaoDaFase, fimPrevisto, focosNoCiclo, posicaoNoCiclo } from './pomodoro';
import { finsDaSessao } from './som';

// fimDeFocoAuto: com a pausa automática a pausa já começou sozinha, então o botão "Iniciar pausa" não faria sentido.
export type CategoriaDoAviso = 'fimDeFoco' | 'fimDeFocoAuto' | 'fimDePausa';

export interface AvisoDeFim {
  id: string; // por posição: agendar de novo com o mesmo id substitui o aviso anterior
  quandoMs: number;
  titulo: string;
  corpo: string;
  tarefaId: number;
  sessaoId: number; // a sessão a que o aviso se refere: uma notificação velha não pode agir sobre a de agora
  categoria: CategoriaDoAviso; // quais botões a notificação leva
}

// Os ids possíveis, para o serviço cancelar tudo o que pode estar agendado.
export const IDS_DOS_AVISOS_DE_FIM = ['fimDeFase1', 'fimDeFase2'] as const;

// O aviso continua agendado um pouco DEPOIS da hora. Tirá-lo da lista antes (como já foi feito, "faltam menos de
// 1 s") fazia a consulta de 1 s cancelar o alarme um instante antes de disparar, e com o app aberto fora do Foco
// a notificação em silêncio nunca chegava (teste no aparelho, 16/12). Alarme sem a permissão exata pode atrasar
// alguns segundos; depois disso o aviso já não vale. Passou da hora, agendar de novo é um não-fazer do sistema.
const TOLERANCIA_DO_ATRASO_MS = 5000;

const comTarefa = (tarefa: string | null, resto: string): string => (tarefa ? `${tarefa} · ${resto}` : resto);

// Um aviso por fim de fase ainda por vir da sessão ativa (com pausa automática, o do foco e o da pausa).
// Pausada, encerrada ou sem sessão: nenhum, e quem agenda cancela o que existia.
// O texto diz onde a pessoa está no ciclo: "Estudar cálculo · 2 de 4. Pausa de 5 min."
export function avisosDeFim(
  ativa: Sessao | null,
  doDia: Sessao[],
  ajustes: Ajustes,
  agoraMs: number,
  tituloDaTarefa: string | null = null,
): AvisoDeFim[] {
  if (!ajustes.notificacoes || !ativa) return [];
  const total = ajustes.ciclosAteALonga;
  const posicao = posicaoNoCiclo(doDia, ativa, ajustes); // o foco (ou o ciclo, se a ativa for pausa)
  // Quantos focos do ciclo já terminaram quando o seguinte começar. Contado à parte da posição, que nunca
  // é menor que 1: uma pausa depois de um foco interrompido não pode dizer "2 de 4" para o primeiro foco.
  const feitos = focosNoCiclo(doDia.filter((s) => s.id < ativa.id)) + (ativa.fase === 'foco' ? 1 : 0);
  return finsDaSessao(ativa, doDia, ajustes)
    .filter((f) => f.fimMs > agoraMs - TOLERANCIA_DO_ATRASO_MS)
    .map((f, i): AvisoDeFim => {
      const base = { id: IDS_DOS_AVISOS_DE_FIM[i], quandoMs: f.fimMs, tarefaId: ativa.tarefaId, sessaoId: ativa.id };
      if (f.fase === 'foco') {
        const pausa = posicao >= total ? 'pausa_longa' : 'pausa_curta';
        const minutos = duracaoDaFase(pausa, ajustes) / 60;
        const nome = pausa === 'pausa_longa' ? 'Pausa longa' : 'Pausa';
        return {
          ...base,
          titulo: 'Foco concluído',
          corpo: `${comTarefa(tituloDaTarefa, `${posicao} de ${total}.`)} ${nome} de ${minutos} min.`,
          categoria: ajustes.pausaAutomatica ? 'fimDeFocoAuto' : 'fimDeFoco',
        };
      }
      const proxima = f.fase === 'pausa_longa' ? 1 : Math.min(total, feitos + 1);
      return {
        ...base,
        titulo: 'Pausa concluída',
        corpo: `Próximo: ${comTarefa(tituloDaTarefa, `${proxima} de ${total}.`)}`,
        categoria: 'fimDePausa',
      };
    });
}

export interface Acompanhamento {
  titulo: string;
  corpo: string;
  fimMs: number | null; // o fim previsto, para o cronômetro regressivo; null = pausado, sem contagem
}

const hhmm = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// A notificação que acompanha a sessão enquanto a pessoa está fora da tela do Foco (em outra tela ou
// com o app em segundo plano). Ela leva o fim previsto: o Android desenha e atualiza sozinho a contagem
// regressiva (módulo nativo pomodot-contagem), e a hora do fim fica no texto, para quem não tem o módulo.
// Foco: o título é a tarefa e o texto diz "Foco 2 de 4 · termina às 14:25". Pausa: o título é a pausa.
// Sessão pausada diz que está pausada, sem contagem.
export function acompanhamentoDoFoco(
  ativa: Sessao | null,
  doDia: Sessao[],
  ajustes: Ajustes,
  foraDaTelaDoFoco: boolean,
  tituloDaTarefa: string | null = null,
): Acompanhamento | null {
  if (!ajustes.notificacoes || !ajustes.acompanhamento || !ativa || ativa.estado !== 'ativa' || !foraDaTelaDoFoco) return null;
  const emFoco = ativa.fase === 'foco';
  const nomeDaFase = emFoco ? 'Foco' : ativa.fase === 'pausa_longa' ? 'Pausa longa' : 'Pausa curta';
  if (ativa.pausadoDesde) {
    return { titulo: `${emFoco ? (tituloDaTarefa ?? 'Foco') : nomeDaFase} · pausado`, corpo: 'Toque para voltar ao Foco.', fimMs: null };
  }
  const fimMs = fimPrevisto(ativa).getTime();
  if (!emFoco) return { titulo: nomeDaFase, corpo: `Termina às ${hhmm(fimMs)}.`, fimMs };
  const posicao = posicaoNoCiclo(doDia, ativa, ajustes);
  return { titulo: tituloDaTarefa ?? 'Foco em andamento', corpo: `Foco ${posicao} de ${ajustes.ciclosAteALonga} · termina às ${hhmm(fimMs)}`, fimMs };
}

export type ComoMostrar = 'silenciar' | 'semSom' | 'comSom';

// O aviso de fim de fase com o app ABERTO. O som já foi tocado pelo app (GatilhoDoSom), então a notificação
// não repete o som nem a vibração:
// - na tela do Foco: nada (ela mesma mostra "FOCO CONCLUÍDO");
// - em outra tela: a notificação aparece, em silêncio;
// - app em segundo plano ou som do app desligado: aviso completo, com o som da notificação.
export function comoMostrarAvisoDeFim(situacao: { appAberto: boolean; somDoAppLigado: boolean; naTelaDoFoco: boolean }): ComoMostrar {
  if (!situacao.appAberto || !situacao.somDoAppLigado) return 'comSom';
  return situacao.naTelaDoFoco ? 'silenciar' : 'semSom';
}
