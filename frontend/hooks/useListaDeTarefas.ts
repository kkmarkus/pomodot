import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio, type Sessao } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type Tarefa } from '../../backend/dados/tarefasRepositorio';
import { contarSessoesPorTarefa, desdeConcluidas, proximaAoConcluir } from '../../backend/regras/tarefas';
import { hojeDe } from '../../backend/utils/datas';

interface Dados {
  tarefas: Tarefa[]; // pendentes + concluídas das últimas 72h
  sessoesPorTarefa: Map<number, number>; // só as que contam (foco com 5 min ou mais)
  ativa: Sessao | null; // pomodoro em andamento
  agora: Date; // o "agora" desta carga: toda a tela usa o mesmo instante
}

// Ponte entre a tela e o banco: carrega ao ganhar foco e depois de cada ação. Nenhuma regra
// aqui; as decisões (próxima ocorrência, agrupamento) vêm de src/regras.
export function useListaDeTarefas() {
  const banco = useBanco();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [dados, setDados] = useState<Dados | null>(null);

  const recarregar = useCallback(async () => {
    const agora = new Date();
    const tarefas = await tarefasRepo.listar({ incluirConcluidasDesde: desdeConcluidas(agora) });
    const pendentes = tarefas.filter((t) => t.concluidaEm === null).map((t) => t.id);
    const sessoes = await sessoesRepo.listarPorTarefas(pendentes);
    const ativa = await sessoesRepo.buscarAtiva();
    setDados({ tarefas, sessoesPorTarefa: contarSessoesPorTarefa(sessoes), ativa, agora });
  }, [tarefasRepo, sessoesRepo]);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  const concluir = useCallback(
    async (tarefa: Tarefa) => {
      const agora = new Date();
      const proxima = proximaAoConcluir(tarefa, hojeDe(agora));
      await tarefasRepo.concluir(tarefa.id, agora.toISOString(), proxima ?? undefined);
      await recarregar();
    },
    [tarefasRepo, recarregar],
  );

  const desfazerConclusao = useCallback(
    async (id: number) => {
      await tarefasRepo.desfazerConclusao(id, new Date().toISOString());
      await recarregar();
    },
    [tarefasRepo, recarregar],
  );

  const reabrir = useCallback(
    async (id: number) => {
      await tarefasRepo.reabrir(id);
      await recarregar();
    },
    [tarefasRepo, recarregar],
  );

  const restaurar = useCallback(
    async (id: number) => {
      await tarefasRepo.restaurar(id);
      await recarregar();
    },
    [tarefasRepo, recarregar],
  );

  return { dados, concluir, desfazerConclusao, reabrir, restaurar };
}
