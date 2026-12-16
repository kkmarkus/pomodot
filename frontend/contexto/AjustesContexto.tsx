import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Banco } from '../../backend/dados/banco';
import { criarPreferenciasRepositorio } from '../../backend/dados/preferenciasRepositorio';
import { AJUSTES_PADRAO, CHAVES, lerAjustes, type Ajustes } from '../../backend/regras/ajustes';
import { corDaPaleta } from '../tema/paletas';

interface Valor {
  ajustes: Ajustes;
  mudar: <C extends keyof Ajustes>(chave: C, valor: Ajustes[C]) => void;
  recarregar: () => Promise<void>; // depois de restaurar um backup
}

const AjustesContexto = createContext<Valor | null>(null);

export function useAjustes(): Valor {
  const valor = useContext(AjustesContexto);
  if (!valor) throw new Error('useAjustes fora do AjustesProvider');
  return valor;
}

export const useDestaque = (): string => corDaPaleta(useAjustes().ajustes.corDeDestaque);

// Lidos uma vez na raiz, junto com o banco, para a primeira tela já nascer com os valores certos.
export function useAjustesSalvos(banco: Banco | null): Ajustes | null {
  const [salvos, setSalvos] = useState<Ajustes | null>(null);
  useEffect(() => {
    if (!banco) return;
    let vivo = true;
    criarPreferenciasRepositorio(banco).listar().then(
      (preferencias) => vivo && setSalvos(lerAjustes(preferencias)),
      (erro) => {
        console.error(erro);
        if (vivo) setSalvos(AJUSTES_PADRAO); // melhor abrir com o padrão do que não abrir
      },
    );
    return () => {
      vivo = false;
    };
  }, [banco]);
  return salvos;
}

export function AjustesProvider({ banco, iniciais, children }: { banco: Banco; iniciais: Ajustes; children: ReactNode }) {
  const repo = useMemo(() => criarPreferenciasRepositorio(banco), [banco]);
  const [ajustes, setAjustes] = useState(iniciais);

  const recarregar = useCallback(async () => setAjustes(lerAjustes(await repo.listar())), [repo]);

  // A tela muda na hora; se não der para gravar, volta ao que está no banco.
  const mudar = useCallback(
    <C extends keyof Ajustes>(chave: C, valor: Ajustes[C]) => {
      setAjustes((atuais) => ({ ...atuais, [chave]: valor }));
      repo.definir(CHAVES[chave], String(valor)).catch((erro) => {
        console.error(erro);
        void recarregar();
      });
    },
    [repo, recarregar],
  );

  const valor = useMemo(() => ({ ajustes, mudar, recarregar }), [ajustes, mudar, recarregar]);
  return <AjustesContexto.Provider value={valor}>{children}</AjustesContexto.Provider>;
}
