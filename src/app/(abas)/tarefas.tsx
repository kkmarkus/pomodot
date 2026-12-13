import { TelaProvisoria } from '../../componentes/TelaProvisoria';

export default function Tarefas() {
  return <TelaProvisoria nome="TAREFAS" irPara={[{ rotulo: "NOVA TAREFA", rota: "/nova-tarefa" }]} />;
}
