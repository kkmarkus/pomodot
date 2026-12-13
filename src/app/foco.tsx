import { TelaProvisoria } from '../componentes/TelaProvisoria';

export default function Foco() {
  return <TelaProvisoria nome="FOCO" irPara={[{ rotulo: "ENCERRAR", rota: "/resumo" }]} voltar />;
}
