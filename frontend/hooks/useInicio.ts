import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio, type Sessao } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type Tarefa } from '../../backend/dados/tarefasRepositorio';
import { focoEsperandoPausa } from '../../backend/regras/pomodoro';
import { desdeConcluidas } from '../../backend/regras/tarefas';
import { criarCicloPomodoro } from '../../backend/servicos/pomodoro/ciclo';
import { useAjustes } from '../contexto/AjustesContexto';

interface Dados {
  agora: Date;
  tarefas: Tarefa[];
  sessoes: Sessao[]; // todas as que contam, com a ativa
  temHistorico: boolean; // alguma tarefa já existiu
  titulo: string; // da tarefa do pomodoro em andamento, ou do que espera a pausa
}

// A única escrita é começar a pausa que ficou pendente; o resto é da tela Foco.
export function useInicio() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [dados, setDados] = useState<Dados | null>(null);
  const [dispensadas, setDispensadas] = useState<number[]>([]);

  // Sair do app conta como fechar: na volta o aviso aparece de novo.
  useEffect(() => {
    const inscricao = AppState.addEventListener('change', (situacao) => situacao === 'background' && setDispensadas([]));
    return () => inscricao.remove();
  }, []);

  const recarregar = useCallback(async () => {
    const agora = new Date();
    const tarefas = await tarefasRepo.listar({ incluirConcluidasDesde: desdeConcluidas(agora) });
    const sessoes = await sessoesRepo.listarEntre('0', '9999');
    const emPauta = sessoes.find((s) => s.estado === 'ativa') ?? focoEsperandoPausa(sessoes, agora);
    const titulo = emPauta ? ((await tarefasRepo.buscarPorId(emPauta.tarefaId))?.titulo ?? '') : '';
    const temHistorico = (await tarefasRepo.listarTodas()).length > 0;
    setDados({ agora, tarefas, sessoes, titulo, temHistorico });
  }, [tarefasRepo, sessoesRepo]);

  useFocusEffect(
    useCallback(() => {
      const atualizar = () => void recarregar().catch((erro) => console.error(erro));
      atualizar();
      // O dia pode ter virado enquanto o app estava minimizado.
      const inscricao = AppState.addEventListener('change', (situacao) => situacao === 'active' && atualizar());
      return () => inscricao.remove();
    }, [recarregar]),
  );

  const iniciarPausa = useCallback(
    async (tarefaId: number) => {
      await criarCicloPomodoro(sessoesRepo, ajustes).iniciarPausa(tarefaId, new Date());
    },
    [sessoesRepo, ajustes],
  );

  return { dados, dispensadas, dispensarAviso: setDispensadas, iniciarPausa };
}
