// Valores padrão dos ajustes. Chave ausente nas preferências = padrão, então um ajuste novo
// não exige migração. A Etapa 9 liga isto à tela de Ajustes.
export interface Ajustes {
  focoMin: number;
  pausaCurtaMin: number;
  pausaLongaMin: number;
  ciclosAteALonga: number;
  pausaAutomatica: boolean;
  metaHorasDia: number;
}

export const AJUSTES_PADRAO: Ajustes = {
  focoMin: 25,
  pausaCurtaMin: 5,
  pausaLongaMin: 15,
  ciclosAteALonga: 4,
  pausaAutomatica: false,
  metaHorasDia: 4,
};
