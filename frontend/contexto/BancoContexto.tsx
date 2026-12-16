import { createContext, useContext, useEffect, useState } from 'react';

import { abrirBanco } from '../../backend/dados/abrirBanco';
import type { Banco } from '../../backend/dados/banco';

const BancoContexto = createContext<Banco | null>(null);
export const BancoProvider = BancoContexto.Provider;

export function useBanco(): Banco {
  const banco = useContext(BancoContexto);
  if (!banco) throw new Error('useBanco fora do BancoProvider: o banco ainda não abriu');
  return banco;
}

// Abre e migra o banco uma vez só, na raiz. Devolve null enquanto abre; se falhar, o erro
// sobe para a tela de erro do Expo Router (melhor que um app que parece vazio).
export function useAbrirBanco(): Banco | null {
  const [banco, setBanco] = useState<Banco | null>(null);
  const [erro, setErro] = useState<Error | null>(null);

  useEffect(() => {
    let ativo = true;
    abrirBanco().then(
      (b) => ativo && setBanco(b),
      (e) => ativo && setErro(e instanceof Error ? e : new Error(String(e))),
    );
    return () => {
      ativo = false;
    };
  }, []);

  if (erro) throw erro;
  return banco;
}
