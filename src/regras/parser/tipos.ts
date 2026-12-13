import type { Recorrencia } from '../recorrencia';

export type TipoMarca = 'data' | 'hora' | 'recorrencia';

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
  | 'horario_passado';

export interface Aviso {
  codigo: CodigoAviso;
  mensagem: string;
  // O que o parser sugere em vez do que foi digitado. Nunca é aplicado sozinho.
  sugestao?: { prazoData: string; prazoHora: string | null };
}

export interface TarefaInterpretada {
  linha: string;
  titulo: string; // vazio quando a linha só tinha data/hora
  prazoData: string | null; // AAAA-MM-DD
  prazoHora: string | null; // HH:MM; só existe com prazoData
  recorrencia: Recorrencia | null;
  avisos: Aviso[];
  marcas: Marca[];
}

export interface Interpretacao {
  tarefas: TarefaInterpretada[];
  // Algo parecia data/hora mas não pôde ser lido, ou sobrou título vazio, ou não há texto.
  naoEntendi: boolean;
}
