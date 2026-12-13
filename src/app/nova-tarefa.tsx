import { useLocalSearchParams } from 'expo-router';

import { TelaProvisoria } from '../componentes/TelaProvisoria';

export default function NovaTarefa() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <TelaProvisoria nome={id ? 'EDITAR TAREFA' : 'NOVA TAREFA'} detalhe={id ? `tarefa ${id}` : 'nova'} voltar />;
}
