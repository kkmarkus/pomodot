import { useCallback, useEffect, useState } from 'react';

import { criarPreferenciasRepositorio } from '../../backend/dados/preferenciasRepositorio';
import { useBanco } from '../contexto/BancoContexto';

const PREFIXO = 'dica_';

// Uma dica de primeiro uso: aparece uma vez e, depois de fechada, nunca mais. `pendente` só vira `true`
// depois de ler o banco: até lá é `false`, para a dica não piscar para quem já a viu.
export function useDica(nome: string): { pendente: boolean; marcarComoVista: () => void } {
  const banco = useBanco();
  const [pendente, setPendente] = useState(false);

  useEffect(() => {
    let vivo = true;
    criarPreferenciasRepositorio(banco)
      .obter(PREFIXO + nome)
      .then(
        (valor) => vivo && setPendente(valor !== 'vista'),
        (erro) => console.error(erro), // na dúvida, não mostra
      );
    return () => {
      vivo = false;
    };
  }, [banco, nome]);

  const marcarComoVista = useCallback(() => {
    setPendente(false);
    criarPreferenciasRepositorio(banco)
      .definir(PREFIXO + nome, 'vista')
      .catch((erro: unknown) => console.error(erro));
  }, [banco, nome]);

  return { pendente, marcarComoVista };
}
