import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { DiaDoMapa } from '../../backend/regras/estatisticas';
import { cores } from '../tema/cores';
import { coresDasAtividades } from '../tema/paletas';
import { fontes } from '../tema/tipografia';

const LARGURA_DAS_LETRAS = 14;
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// Intensidade pelo total do dia; a cor, pela atividade que dominou.
const opacidadeDe = (segundos: number) => (segundos < 1800 ? 0.45 : segundos < 3600 ? 0.7 : 1);

export function MapaDeFoco({ semanas }: { semanas: (DiaDoMapa | null)[][] }) {
  const [largura, setLargura] = useState(0);
  const passo = largura > 0 ? (largura - LARGURA_DAS_LETRAS) / semanas.length : 0;
  const diasComFoco = semanas.flat().filter((d) => d && d.segundos > 0).length;

  return (
    <View
      onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Mapa dos últimos 6 meses: ${diasComFoco} dias com foco`}
      style={estilos.linha}
    >
      <View style={{ width: LARGURA_DAS_LETRAS }} importantForAccessibility="no-hide-descendants">
        {LETRAS.map((letra, i) => (
          <Text key={i} style={[estilos.letra, { height: passo, lineHeight: passo }]} allowFontScaling={false}>
            {letra}
          </Text>
        ))}
      </View>
      {passo > 0 && (
        <Svg width={passo * semanas.length} height={passo * 7}>
          {semanas.map((semana, x) =>
            semana.map((dia, y) =>
              dia ? (
                <Circle
                  key={dia.iso}
                  cx={(x + 0.5) * passo}
                  cy={(y + 0.5) * passo}
                  r={passo * 0.38}
                  fill={dia.segundos === 0 ? cores.pontoVazio : dia.cor === null ? cores.textoSecundario : coresDasAtividades[dia.cor]}
                  fillOpacity={dia.segundos === 0 ? 1 : opacidadeDe(dia.segundos)}
                />
              ) : null,
            ),
          )}
        </Svg>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row' },
  letra: { fontFamily: fontes.texto, fontSize: 8, color: cores.textoSecundario },
});
