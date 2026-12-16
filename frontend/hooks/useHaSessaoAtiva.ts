import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';

const CONSULTA_A_CADA_MS = 2000;

// Há um pomodoro ativo e o app está na tela? Quem só faz sentido nesse caso (o sensor do Standby)
// usa isto para ficar desligado o resto do tempo. Uma consulta pequena a cada 2 s, só em primeiro plano.
export function useHaSessaoAtiva(): boolean {
  const banco = useBanco();
  const [ha, setHa] = useState(false);

  useEffect(() => {
    const repo = criarSessoesRepositorio(banco);
    let vivo = true;
    let consulta: ReturnType<typeof setInterval> | null = null;

    const verificar = () =>
      repo.buscarAtiva().then(
        (ativa) => vivo && setHa(ativa !== null),
        (erro) => console.error(erro),
      );
    const comecar = () => {
      if (consulta) return;
      void verificar();
      consulta = setInterval(() => void verificar(), CONSULTA_A_CADA_MS);
    };
    const parar = () => {
      if (consulta) clearInterval(consulta);
      consulta = null;
      setHa(false); // em segundo plano o sensor também fica desligado
    };

    if (AppState.currentState === 'active') comecar();
    const inscricao = AppState.addEventListener('change', (estado) => (estado === 'active' ? comecar() : parar()));
    return () => {
      vivo = false;
      inscricao.remove();
      if (consulta) clearInterval(consulta);
    };
  }, [banco]);

  return ha;
}
