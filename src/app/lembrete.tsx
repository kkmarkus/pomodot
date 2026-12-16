import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useBanco } from '../../frontend/contexto/BancoContexto';
import { FolhaDeConfirmacao } from '../../frontend/componentes/FolhaDeConfirmacao';
import { cores } from '../../frontend/tema/cores';
import { criarTarefasRepositorio, type Tarefa } from '../../backend/dados/tarefasRepositorio';
import { ehLembrete, proximaAoConcluir } from '../../backend/regras/tarefas';
import { hojeDe } from '../../backend/utils/datas';

// Para onde a notificação "na hora da tarefa" leva. Pergunta antes de agir: tocar na notificação não
// pode iniciar um foco sozinho. Tarefa de 0 pomodoros é lembrete, então o botão é CONCLUIR.
export default function Lembrete() {
  const banco = useBanco();
  const { tarefaId, acao, n: marcaDaAcao } = useLocalSearchParams<{ tarefaId?: string; acao?: string; n?: string }>();
  const [tarefa, setTarefa] = useState<Tarefa | null>(null);

  useEffect(() => {
    let vivo = true;
    criarTarefasRepositorio(banco)
      .buscarPorId(Number(tarefaId))
      .then(
        (t) => {
          if (!vivo) return;
          // Já concluída ou excluída (a notificação ficou velha): não há o que perguntar.
          if (!t || t.concluidaEm || t.excluidaEm) router.replace('/');
          else setTarefa(t);
        },
        (erro) => {
          console.error(erro);
          if (vivo) router.replace('/');
        },
      );
    return () => {
      vivo = false;
    };
  }, [banco, tarefaId]);

  const lembrete = tarefa !== null && ehLembrete(tarefa);

  const confirmar = async () => {
    if (!tarefa) return;
    try {
      if (lembrete) {
        const agora = new Date();
        const proxima = proximaAoConcluir(tarefa, hojeDe(agora));
        await criarTarefasRepositorio(banco).concluir(tarefa.id, agora.toISOString(), proxima ?? undefined);
        router.replace('/');
      } else {
        router.replace({ pathname: '/foco', params: { tarefaId: String(tarefa.id) } });
      }
    } catch (erro) {
      console.error(erro);
    }
  };

  // Botão da notificação (Iniciar foco ou Concluir): o mesmo que tocar no botão da folha. A tarefa já foi
  // conferida acima (sumida, concluída ou excluída volta para o Início sem fazer nada).
  const acaoJaTratada = useRef<string | null>(null);
  useEffect(() => {
    if (!tarefa || !acao || !marcaDaAcao || acaoJaTratada.current === marcaDaAcao) return;
    acaoJaTratada.current = marcaDaAcao;
    if ((acao === 'concluir' && lembrete) || (acao === 'iniciarFoco' && !lembrete)) void confirmar();
  });

  return (
    <View style={estilos.tela}>
      <FolhaDeConfirmacao
        visivel={tarefa !== null}
        rotulo={lembrete ? `LEMBRETE · ${tarefa?.prazoHora ?? ''}` : `HORA DA TAREFA · ${tarefa?.prazoHora ?? ''}`}
        titulo={tarefa?.titulo ?? ''}
        textoDoConfirmar={lembrete ? 'CONCLUIR' : 'INICIAR FOCO'}
        aoCancelar={() => router.replace('/')}
        aoConfirmar={() => void confirmar()}
      />
    </View>
  );
}

const estilos = StyleSheet.create({ tela: { flex: 1, backgroundColor: cores.fundo } });
