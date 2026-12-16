import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio, type Sessao } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type Tarefa } from '../../backend/dados/tarefasRepositorio';

interface Dados {
  agora: Date;
  tarefas: Tarefa[]; // todas, inclusive excluídas e concluídas antigas
  sessoes: Sessao[];
}

// Só leitura.
export function useEstatisticas() {
  const banco = useBanco();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [dados, setDados] = useState<Dados | null>(null);

  useFocusEffect(
    useCallback(() => {
      const atualizar = () =>
        void Promise.all([tarefasRepo.listarTodas(), sessoesRepo.listarEntre('0', '9999')]).then(
          ([tarefas, sessoes]) => setDados({ agora: new Date(), tarefas, sessoes }),
          (erro) => console.error(erro),
        );
      atualizar();
      const inscricao = AppState.addEventListener('change', (situacao) => situacao === 'active' && atualizar());
      return () => inscricao.remove();
    }, [tarefasRepo, sessoesRepo]),
  );

  return dados;
}
