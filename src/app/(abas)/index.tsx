import { TelaProvisoria } from '../../componentes/TelaProvisoria';

export default function Inicio() {
  return <TelaProvisoria nome="INÍCIO" irPara={[{ rotulo: "ABRIR FOCO", rota: "/foco" }, { rotulo: "NOVA TAREFA", rota: "/nova-tarefa" }, { rotulo: "GALERIA DE COMPONENTES", rota: "/galeria" }]} />;
}
