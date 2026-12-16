// Os ajustes do app: padrões, limites e como são guardados nas preferências. Chave ausente ou
// estragada = padrão, então um ajuste novo não exige migração.

// Ids das cores de destaque. Os valores das cores ficam em frontend/tema/paletas.ts; aqui só o que o
// ajuste guarda e valida, para que o backend não dependa do tema.
export const IDS_DE_PALETA = ['azul', 'musgo', 'terracota', 'ameixa', 'vermelho', 'petroleo'] as const;
export type IdPaleta = (typeof IDS_DE_PALETA)[number];
export const paletaPadrao: IdPaleta = 'azul';

export interface Ajustes {
  focoMin: number;
  pausaCurtaMin: number;
  pausaLongaMin: number;
  ciclosAteALonga: number;
  pausaAutomatica: boolean;
  metaHorasDia: number;
  avisos: boolean; // o card de tarefas atrasadas no Início
  standby: boolean; // deitar o celular com um pomodoro ativo
  somAoTerminar: boolean; // toca um aviso quando a fase acaba, com o app aberto
  notificacoes: boolean; // notificação no fim da fase, com o app fechado ou a tela bloqueada
  vibracao: boolean; // vibra no aviso de fim de fase
  acompanhamento: boolean; // notificação com o horário do fim, ao sair da tela do Foco
  corDeDestaque: IdPaleta;
}

export const AJUSTES_PADRAO: Ajustes = {
  focoMin: 25,
  pausaCurtaMin: 5,
  pausaLongaMin: 15,
  ciclosAteALonga: 4,
  pausaAutomatica: false,
  metaHorasDia: 4,
  avisos: true,
  standby: true,
  somAoTerminar: true,
  notificacoes: true,
  vibracao: true,
  acompanhamento: true,
  corDeDestaque: paletaPadrao,
};

export const LIMITES = {
  focoMin: { min: 5, max: 90, passo: 5 },
  pausaCurtaMin: { min: 1, max: 30, passo: 1 },
  pausaLongaMin: { min: 5, max: 60, passo: 5 },
  ciclosAteALonga: { min: 2, max: 8, passo: 1 },
  metaHorasDia: { min: 1, max: 12, passo: 1 },
} as const;

export type AjusteNumerico = keyof typeof LIMITES;
export type AjusteDeLigar = 'pausaAutomatica' | 'avisos' | 'standby' | 'somAoTerminar' | 'notificacoes' | 'vibracao' | 'acompanhamento';

export const CHAVES: Record<keyof Ajustes, string> = {
  focoMin: 'foco_min',
  pausaCurtaMin: 'pausa_curta_min',
  pausaLongaMin: 'pausa_longa_min',
  ciclosAteALonga: 'ciclos_ate_a_longa',
  pausaAutomatica: 'pausa_automatica',
  metaHorasDia: 'meta_horas_dia',
  avisos: 'avisos',
  standby: 'standby',
  somAoTerminar: 'som_ao_terminar',
  notificacoes: 'notificacoes',
  vibracao: 'vibracao',
  acompanhamento: 'acompanhamento',
  corDeDestaque: 'cor_de_destaque',
};

const limitar = (chave: AjusteNumerico, n: number): number => Math.min(LIMITES[chave].max, Math.max(LIMITES[chave].min, n));

export function lerAjustes(salvos: Record<string, string>): Ajustes {
  const numero = (chave: AjusteNumerico) => {
    const texto = salvos[CHAVES[chave]];
    return texto && Number.isInteger(Number(texto)) ? limitar(chave, Number(texto)) : AJUSTES_PADRAO[chave];
  };
  const ligado = (chave: AjusteDeLigar) => {
    const texto = salvos[CHAVES[chave]];
    return texto === 'true' || texto === 'false' ? texto === 'true' : AJUSTES_PADRAO[chave];
  };
  return {
    focoMin: numero('focoMin'),
    pausaCurtaMin: numero('pausaCurtaMin'),
    pausaLongaMin: numero('pausaLongaMin'),
    ciclosAteALonga: numero('ciclosAteALonga'),
    pausaAutomatica: ligado('pausaAutomatica'),
    metaHorasDia: numero('metaHorasDia'),
    avisos: ligado('avisos'),
    standby: ligado('standby'),
    somAoTerminar: ligado('somAoTerminar'),
    notificacoes: ligado('notificacoes'),
    vibracao: ligado('vibracao'),
    acompanhamento: ligado('acompanhamento'),
    corDeDestaque: IDS_DE_PALETA.find((id) => id === salvos[CHAVES.corDeDestaque]) ?? AJUSTES_PADRAO.corDeDestaque,
  };
}

export const somarPasso = (chave: AjusteNumerico, valor: number, direcao: 1 | -1): number =>
  limitar(chave, valor + direcao * LIMITES[chave].passo);

// Um pomodoro ocupa o foco e a pausa curta: é a conta do parser ("1h" = 2) e da meta do Resumo.
export const minutosPorPomodoro = (a: Ajustes): number => a.focoMin + a.pausaCurtaMin;

// As barras de POMODOROS HOJE. O teto evita uma fileira ilegível com foco muito curto.
export const pomodorosDaMeta = (a: Ajustes): number =>
  Math.min(24, Math.max(1, Math.round((a.metaHorasDia * 60) / minutosPorPomodoro(a))));
