import { DatabaseSync } from 'node:sqlite';

import type { Banco, Parametro } from '../../dados/banco';

// Banco em memória com o mesmo contrato do expo-sqlite, para testar SQL de
// verdade (CHECK, índices, migrações) sem módulo nativo.
export function criarBancoDeTeste(): Banco {
  const bd = new DatabaseSync(':memory:');
  bd.exec('PRAGMA foreign_keys = ON');
  // Linhas do node:sqlite têm protótipo nulo; o espalhamento iguala ao expo.
  const copiar = <T>(linha: unknown) => ({ ...(linha as object) }) as T;

  return {
    async execAsync(sql) {
      bd.exec(sql);
    },
    async runAsync(sql, ...parametros: Parametro[]) {
      const r = bd.prepare(sql).run(...parametros);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getAllAsync<T>(sql: string, ...parametros: Parametro[]) {
      return bd.prepare(sql).all(...parametros).map((l) => copiar<T>(l));
    },
    async getFirstAsync<T>(sql: string, ...parametros: Parametro[]) {
      const linha = bd.prepare(sql).get(...parametros);
      return linha === undefined ? null : copiar<T>(linha);
    },
    async withTransactionAsync(tarefa) {
      bd.exec('BEGIN');
      try {
        await tarefa();
        bd.exec('COMMIT');
      } catch (erro) {
        bd.exec('ROLLBACK');
        throw erro;
      }
    },
  };
}
