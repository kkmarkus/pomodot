import Svg, { Path } from 'react-native-svg';

import { caminhoSolido } from './IconePixel';

// Sininho 7x7 em pontos: marca a tarefa que tem hora (lembrete).
const DESENHO = ['...#...', '..###..', '.#####.', '.#####.', '.#####.', '#######', '...#...'];

const CAMINHO = caminhoSolido(DESENHO);

export function SinoPixel({ cor, tamanho = 9 }: { cor: string; tamanho?: number }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 7 7" accessibilityLabel="lembrete">
      <Path d={CAMINHO} fill={cor} />
    </Svg>
  );
}
