import type { Banco } from '../banco';
import { migracoes, type Migracao } from './lista';

export async function migrar(banco: Banco, lista: Migracao[] = migracoes): Promise<void> {
  lista.forEach((m, i) => {
    if (m.versao !== i + 1) throw new Error(`Migração fora de ordem: esperada ${i + 1}, veio ${m.versao}`);
  });

  const linha = await banco.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const atual = linha?.user_version ?? 0;
  if (atual > lista.length) {
    // APK mais antigo que o banco: melhor parar do que gravar num esquema desconhecido.
    throw new Error(`Banco na versão ${atual}, mas este app só conhece até a ${lista.length}`);
  }

  for (const m of lista.slice(atual)) {
    // Esquema e user_version na mesma transação: se falhar, nada fica pela metade.
    await banco.withTransactionAsync(async () => {
      await banco.execAsync(m.sql);
      await banco.execAsync(`PRAGMA user_version = ${m.versao}`);
    });
  }
}
