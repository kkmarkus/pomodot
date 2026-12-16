import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio, type Sessao } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../backend/dados/tarefasRepositorio';
import { venceu } from '../../backend/regras/pomodoro';
import { criarCicloPomodoro } from '../../backend/servicos/pomodoro/ciclo';
import { useAjustes } from '../contexto/AjustesContexto';

interface Estado {
  sessao: Sessao | null; // a ativa, ou a que acabou e espera o próximo passo
  titulo: string;
  doDia: Sessao[];
  outraEmAndamento: boolean; // pediram foco numa tarefa com outro pomodoro rodando
}

// Ponte entre a tela Foco e o ciclo. As operações entram numa fila: o relógio, o toque e a
// volta ao app não podem mexer no banco ao mesmo tempo.
export function useSessaoDeFoco(tarefaPedida: number | null) {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const ciclo = useMemo(() => criarCicloPomodoro(criarSessoesRepositorio(banco), ajustes), [banco, ajustes]);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [agora, setAgora] = useState(() => new Date());
  const [falha, setFalha] = useState(false);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const aberta = useRef(false);

  const enfileirar = useCallback(<T,>(acao: () => Promise<T>): Promise<T | undefined> => {
    const resultado = fila.current.then(acao).then(
      (v) => {
        setFalha(false);
        return v;
      },
      (erro) => {
        console.error(erro);
        setFalha(true);
        return undefined;
      },
    );
    fila.current = resultado;
    return resultado;
  }, []);

  const mostrar = useCallback(
    async (sessao: Sessao | null, outraEmAndamento?: boolean) => {
      const instante = new Date();
      const tarefa = sessao && (await tarefasRepo.buscarPorId(sessao.tarefaId));
      const doDia = await ciclo.doDia(instante);
      setAgora(instante);
      setEstado((antes) => ({
        sessao,
        titulo: tarefa?.titulo ?? '',
        doDia,
        outraEmAndamento: outraEmAndamento ?? antes?.outraEmAndamento ?? false,
      }));
    },
    [tarefasRepo, ciclo],
  );

  const sincronizar = useCallback(
    () =>
      enfileirar(async () => {
        const { ativa, fechada } = await ciclo.sincronizar(new Date());
        if (ativa || fechada) await mostrar(ativa ?? fechada);
      }),
    [enfileirar, ciclo, mostrar],
  );

  // Ao abrir: continua o que está rodando; senão começa o foco pedido.
  useEffect(() => {
    if (aberta.current) return;
    aberta.current = true;
    void enfileirar(async () => {
      const { ativa, fechada } = await ciclo.sincronizar(new Date());
      if (ativa) await mostrar(ativa, tarefaPedida !== null && ativa.tarefaId !== tarefaPedida);
      else if (tarefaPedida !== null) await mostrar(await ciclo.iniciarFoco(tarefaPedida, new Date()));
      else await mostrar(fechada);
    });
  }, [enfileirar, ciclo, mostrar, tarefaPedida]);

  // O intervalo só redesenha: o tempo vem dos horários gravados.
  const sessao = estado?.sessao ?? null;
  const rodando = sessao?.estado === 'ativa' && !sessao.pausadoDesde;
  useEffect(() => {
    if (!rodando) return;
    const id = setInterval(() => {
      const instante = new Date();
      setAgora(instante);
      if (venceu(sessao, instante)) void sincronizar();
    }, 500);
    return () => clearInterval(id);
  }, [rodando, sessao, sincronizar]);

  useEffect(() => {
    const inscricao = AppState.addEventListener('change', (situacao) => {
      if (situacao !== 'active') return;
      setAgora(new Date());
      void sincronizar();
    });
    return () => inscricao.remove();
  }, [sincronizar]);

  return {
    estado,
    agora,
    falha,
    iniciarFoco: (tarefaId: number) =>
      enfileirar(async () => mostrar(await ciclo.iniciarFoco(tarefaId, new Date()), false)),
    iniciarPausa: (tarefaId: number) =>
      enfileirar(async () => mostrar(await ciclo.iniciarPausa(tarefaId, new Date()))),
    pularPausa: (tarefaId: number) =>
      enfileirar(async () => {
        await ciclo.encerrar(new Date());
        await mostrar(await ciclo.iniciarFoco(tarefaId, new Date()));
      }),
    alternarPausa: () =>
      enfileirar(async () => {
        const nova = await ciclo.alternarPausa(new Date());
        if (nova) await mostrar(nova);
      }),
    // Devolve o foco que o Resumo vai mostrar (null se a tela não tem nenhum).
    encerrar: () =>
      enfileirar(async () => {
        const instante = new Date();
        const atual = (await ciclo.encerrar(instante)) ?? sessao;
        if (!atual) return null;
        if (atual.fase === 'foco') return atual.id;
        const antes = (await ciclo.doDia(instante)).filter((s) => s.fase === 'foco' && s.tarefaId === atual.tarefaId);
        return antes.at(-1)?.id ?? null;
      }),
  };
}
