import { useLocalSearchParams } from 'expo-router';

import { TelaProvisoria } from '../componentes/TelaProvisoria';

export default function Foco() {
  const { tarefaId } = useLocalSearchParams<{ tarefaId?: string }>();
  return <TelaProvisoria nome="FOCO" detalhe={tarefaId ? `tarefa ${tarefaId}` : 'sem tarefa'} irPara={[{ rotulo: 'ENCERRAR', rota: '/resumo' }]} voltar />;
}
