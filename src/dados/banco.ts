// Subconjunto da API do expo-sqlite que o app realmente usa. Declarar só isso
// deixa o banco de teste (node:sqlite) honesto: se ele não imitar esta forma,
// o tsc reclama. Parâmetros são sempre posicionais (?).
export type Parametro = string | number | null;

export interface Banco {
  execAsync(sql: string): Promise<void>;
  runAsync(
    sql: string,
    ...parametros: Parametro[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, ...parametros: Parametro[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...parametros: Parametro[]): Promise<T | null>;
  withTransactionAsync(tarefa: () => Promise<void>): Promise<void>;
}
