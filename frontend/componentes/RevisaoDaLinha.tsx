import { StyleSheet, View } from 'react-native';

import type { DadosTarefa } from '../../backend/dados/tarefasRepositorio';
import { horaSemDia, mostrarChips } from '../../backend/regras/novaTarefa';
import { espaco } from '../tema/espaco';
import type { TarefaInterpretada } from '../../backend/regras/parser';
import type { Mudanca } from '../../backend/regras/textoDaTarefa';
import { CamposDaTarefa } from './CamposDaTarefa';
import { SeletorDeEstimativa } from './SeletorDeEstimativa';

interface Props {
  lida: TarefaInterpretada;
  rascunho: Required<DadosTarefa>;
  agora: Date;
  aoMudar: (m: Mudanca) => void;
  aoEstimar: (n: number) => void;
}

// Os campos editáveis de uma linha do texto. Com uma linha só, ficam sempre abertos.
export function RevisaoDaLinha({ lida, rascunho, agora, aoMudar, aoEstimar }: Props) {
  return (
    <View style={estilos.grade}>
      <CamposDaTarefa
        prazoData={rascunho.prazoData}
        prazoHora={rascunho.prazoHora}
        recorrencia={rascunho.recorrencia}
        agora={agora}
        mostrarChips={mostrarChips(lida)}
        notaDaHora={horaSemDia(lida) ? 'Falta escolher o prazo.' : undefined}
        aoMudar={aoMudar}
      />
      <SeletorDeEstimativa valor={rascunho.estimativa} aoMudar={aoEstimar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', rowGap: espaco.entreCards, columnGap: espaco.entreColunas },
});
