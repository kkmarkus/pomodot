import type { Banco } from './banco';

// Só guarda texto. Valores padrão e conversão de tipos ficam em src/regras:
// chave ausente = padrão, então ajuste novo não exige migração.
export function criarPreferenciasRepositorio(banco: Banco) {
  return {
    async obter(chave: string): Promise<string | null> {
      const l = await banco.getFirstAsync<{ valor: string }>('SELECT valor FROM preferencias WHERE chave = ?', chave);
      return l ? l.valor : null;
    },

    async definir(chave: string, valor: string): Promise<void> {
      await banco.runAsync(
        'INSERT INTO preferencias (chave, valor) VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor',
        chave,
        valor,
      );
    },

    async listar(): Promise<Record<string, string>> {
      const linhas = await banco.getAllAsync<{ chave: string; valor: string }>('SELECT chave, valor FROM preferencias');
      return Object.fromEntries(linhas.map((l) => [l.chave, l.valor]));
    },
  };
}
