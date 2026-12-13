import { openDatabaseAsync } from 'expo-sqlite';

import type { Banco } from './banco';
import { migrar } from './migracoes/migrar';

export async function abrirBanco(): Promise<Banco> {
  const banco = await openDatabaseAsync('pomodot.db');
  // O PRAGMA não vale dentro de transação, por isso vem antes de migrar().
  await banco.execAsync('PRAGMA foreign_keys = ON');
  await migrar(banco);
  return banco;
}
