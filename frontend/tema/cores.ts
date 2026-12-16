// Tokens de cor do app. Telas e componentes nunca usam hex soltos: assim a troca
// da cor de destaque (Ajustes) e qualquer ajuste de contraste acontecem num lugar só.
export const cores = {
  // preto absoluto: no AMOLED só o #000 desliga o pixel
  fundo: '#000000',
  card: '#101015',
  borda: '#1C1C22',
  bordaForte: '#2E2E36',
  trilho: '#24242C',
  pontoApagado: '#141418',
  // ponto de progresso ainda por fazer
  pontoVazio: '#2A2A30',
  // fundo escurecido atrás de folhas e diálogos
  veu: 'rgba(0, 0, 0, 0.72)',
  // aro do dial de pontos: só decoração, sem texto por cima
  anel: '#3A3A40',

  creme: '#F1F0E1',
  textoClaro: '#C9C8BB',
  // texto pequeno secundário: #8E8D86 passa de 4.5:1 no fundo e no card
  textoSecundario: '#8E8D86',
  // só para ícones inativos e decoração; reprova como texto pequeno (~4:1)
  decorativo: '#6E6D67',
  textoSobreCreme: '#101015',

  // atividades nas estatísticas: as 5 com mais foco; as demais ficam em textoSecundario
  atividade1: '#7E95BE',
  atividade2: '#7FA37D',
  atividade3: '#C98463',
  atividade4: '#9C82B0',
  atividade5: '#D9625A',
} as const;

export type NomeCor = keyof typeof cores;
