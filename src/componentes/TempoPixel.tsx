import { StyleSheet, Text, View } from 'react-native';

import { fontes } from '../tema/tipografia';

interface Props {
  tempo: string; // "mm:ss"
  tamanho: number; // tamanho da fonte dos números
  cor: string;
  rotulo?: string; // para o leitor de tela; sem ele, lê o próprio tempo
  centrado?: boolean; // o tempo está no meio da tela, e não encostado à esquerda
}

// Os ":" da Doto são duas cruzes, que na tela parecem um borrão. Aqui são dois pontos na mesma
// grade dos números: na fonte, cada ponto mede 0,082 do tamanho e a grade anda de 0,1 em 0,1.
const PONTO = 0.082;
const ALTURAS_DOS_PONTOS = [0.409, 0.209]; // acima da linha de base: 3ª e 5ª linhas do número
const ALTURA_DO_NUMERO = 0.7;
// Os números não são centrados no próprio espaço (sobra 0,009 antes e 0,109 depois). Os dois
// pontos ocupam uma coluna com as mesmas sobras, e o vão fica igual dos dois lados.
const SOBRA_ANTES = 0.009;
const SOBRA_DEPOIS = 0.109;
const LARGURA_DOS_DOIS_PONTOS = SOBRA_ANTES + PONTO + SOBRA_DEPOIS;

export function TempoPixel({ tempo, tamanho, cor, rotulo = tempo, centrado = false }: Props) {
  const [minutos, segundos] = tempo.split(':');
  const numero = [estilos.numero, { fontSize: tamanho, color: cor }];

  return (
    // Centrado: compensa a sobra desigual dos números, para o desenho (e não a caixa) ficar no meio.
    <View
      style={[estilos.linha, centrado && { paddingLeft: tamanho * (SOBRA_DEPOIS - SOBRA_ANTES) }]}
      accessible
      accessibilityLabel={rotulo}
    >
      <Text style={numero} allowFontScaling={false}>{minutos}</Text>
      <View style={{ width: tamanho * LARGURA_DOS_DOIS_PONTOS, height: tamanho * ALTURA_DO_NUMERO }}>
        {ALTURAS_DOS_PONTOS.map((altura) => (
          <View
            key={altura}
            style={{
              position: 'absolute',
              left: tamanho * SOBRA_ANTES,
              bottom: tamanho * altura,
              width: tamanho * PONTO,
              height: tamanho * PONTO,
              backgroundColor: cor,
            }}
          />
        ))}
      </View>
      <Text style={numero} allowFontScaling={false}>{segundos}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  // Alinhar pela linha de base põe o pé do quadro dos pontos no pé dos números.
  linha: { flexDirection: 'row', alignItems: 'baseline' },
  numero: { fontFamily: fontes.numero },
});
