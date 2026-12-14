import type { Recorrencia } from '../recorrencia';

export type TipoMarca = 'data' | 'hora' | 'recorrencia' | 'duracao';

// Trecho reconhecido, em posições do texto da `linha` (para a tela destacar).
export interface Marca {
  inicio: number;
  fim: number;
  tipo: TipoMarca;
}

export type CodigoAviso =
  | 'data_invalida'
  | 'hora_invalida'
  | 'intervalo_invertido'
  | 'data_passada'
  | 'horario_passado'
  | 'hora_ficou_para_amanha';

export interface Aviso {
  codigo: CodigoAviso;
  mensagem: string;
  // O que o parser sugere em vez do que foi digitado. Nunca é aplicado sozinho.
  sugestao?: { prazoData: string; prazoHora: string | null };
}

export interface TarefaInterpretada {
  linha: string;
  // Onde `linha` começa no texto digitado (NFC): marca.inicio + inicioNoTexto = posição no campo.
  inicioNoTexto: number;
  titulo: string; // vazio quando a linha só tinha data/hora
  prazoData: string | null; // AAAA-MM-DD
  prazoHora: string | null; // HH:MM; só existe com prazoData
  recorrencia: Recorrencia | null;
  // Pomodoros estimados a partir de uma duração no texto ("2h"); null = o texto não disse.
  estimativa: number | null;
  avisos: Aviso[];
  marcas: Marca[];
  // Tudo que foi lido como data, hora ou repetição, inclusive o inválido. É o que a tela
  // troca quando a pessoa edita um card.
  trechos: { inicio: number; fim: number; campo: CampoDoTexto }[];
}

export type CampoDoTexto = 'data' | 'hora' | 'recorrencia';

export interface OpcoesInterpretacao {
  // Minutos de um pomodoro completo (foco + pausa curta). Padrão 30: "1h" = 2 pomodoros.
  minutosPorPomodoro?: number;
}

export interface Interpretacao {
  tarefas: TarefaInterpretada[];
  // Algo parecia data/hora mas não pôde ser lido, ou sobrou título vazio, ou não há texto.
  naoEntendi: boolean;
}
