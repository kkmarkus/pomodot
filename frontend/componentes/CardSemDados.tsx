import { StyleSheet, Text } from 'react-native';

import type { DiaDoMapa } from '../../backend/regras/estatisticas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Card } from './Card';
import { MapaDeFoco } from './MapaDeFoco';

interface Props {
  semanas: (DiaDoMapa | null)[][]; // o mapa ainda apagado mostra o que vai se preencher
  rotuloDoBotao: string; // o próximo passo, conforme o que já existe
  aoPressionar: () => void;
}

export function CardSemDados({ semanas, rotuloDoBotao, aoPressionar }: Props) {
  return (
    <Card estilo={estilos.card}>
      <Text style={estilos.rotulo}>AINDA SEM DADOS</Text>
      <Text style={estilos.frase}>Seu primeiro pomodoro aparece aqui: horas de foco, sequência de dias e onde foi o tempo.</Text>
      <MapaDeFoco semanas={semanas} />
      <BotaoPrincipal rotulo={rotuloDoBotao} variante="destaque" aoPressionar={aoPressionar} />
    </Card>
  );
}

const estilos = StyleSheet.create({
  card: { gap: 14 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  frase: { fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.creme },
});
