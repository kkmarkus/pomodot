import { StyleSheet, Text, View } from 'react-native';

import { fontes } from '../tema/tipografia';

// Na fonte, cada ponto mede 0,082 do tamanho e a grade anda de 0,1 em 0,1.
const PONTO = 0.082;
const PASSO = 0.1;
const ALTURA_DO_NUMERO = 0.7;
// Os números não são centrados no próprio espaço (sobra 0,009 antes e 0,109 depois). Os sinais
// ocupam colunas com as mesmas sobras, e o vão fica igual dos dois lados.
const SOBRA_ANTES = 0.009;
const SOBRA_DEPOIS = 0.109;
// Descendente vazio da Doto abaixo da base dos dígitos, em fração do tamanho (medido no aparelho).
const DESCENDENTE = 0.25;
// Ascendente da Doto (0,95) menos a altura do dígito (0,7): espaço vazio acima dos números da fonte.
const ASCENDENTE_VAZIO = 0.25;

// Os ":" e a "," da Doto saem como borrões na tela; aqui são desenhados na grade dos números.
// Cada ponto é [coluna, linha], com a linha 0 apoiada na base dos números e a -1 abaixo dela.
const SINAIS: Record<string, { colunas: number; pontos: [number, number][] }> = {
  ':': { colunas: 1, pontos: [[0, 4], [0, 2]] },
  ',': { colunas: 2, pontos: [[1, 0], [0, -1]] },
};

// O 0 da fonte sai com cantos pesados; este é desenhado na mesma grade (5 colunas × 7 linhas), com
// os cantos tirados. Cada ponto é [coluna, linha], a linha 0 sendo a de baixo.
const ZERO = ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'];
const PONTOS_DO_ZERO: [number, number][] = ZERO.flatMap((linha, i) =>
  [...linha].flatMap((c, coluna): [number, number][] => (c === '#' ? [[coluna, ZERO.length - 1 - i]] : [])),
);

interface Props {
  valor: string; // números com ":" ou ",", como "18:50" e "4,6"
  tamanho: number; // tamanho da fonte dos números
  cor: string;
  rotulo?: string; // para o leitor de tela; sem ele, lê o próprio valor
  centrado?: boolean; // o número está no meio da tela, e não encostado à esquerda
  // Só para linhas "número + unidade": os dígitos da fonte (Text) trazem um descendente vazio abaixo
  // da base, que levanta a base da linha em relação a um "0" (View, sem descendente). Isto tira esse
  // espaço para a base da linha ficar igual com qualquer dígito.
  semDescendente?: boolean;
  // A caixa do número é só o desenho: tira também o espaço vazio acima dos dígitos da fonte (ascendente
  // 0,95 contra 0,7 de altura do dígito). Sem isto, um número que sai de "00:00" (todo desenhado na grade)
  // para um dígito da fonte cresce, e o que está ancorado embaixo salta. Para horários que trocam de valor.
  caixaDoDesenho?: boolean;
}

export function NumeroPixel({ valor, tamanho, cor, rotulo = valor, centrado = false, semDescendente = false, caixaDoDesenho = false }: Props) {
  const numero = [estilos.numero, { fontSize: tamanho, color: cor }];

  return (
    // Centrado: compensa a sobra desigual dos números, para o desenho (e não a caixa) ficar no meio.
    <View
      style={[
        estilos.linha,
        centrado && { paddingLeft: tamanho * (SOBRA_DEPOIS - SOBRA_ANTES) },
        (semDescendente || caixaDoDesenho) && /[1-9]/.test(valor) && { marginBottom: -DESCENDENTE * tamanho },
        caixaDoDesenho && /[1-9]/.test(valor) && { marginTop: -ASCENDENTE_VAZIO * tamanho },
      ]}
      accessible
      accessibilityLabel={rotulo}
    >
      {valor.split(/([:,0])/).map((trecho, i) => {
        if (trecho === '') return null;
        const sinal = trecho === '0' ? { colunas: 5, pontos: PONTOS_DO_ZERO } : SINAIS[trecho];
        if (!sinal) {
          return (
            <Text key={i} style={numero} allowFontScaling={false}>
              {trecho}
            </Text>
          );
        }
        const largura = SOBRA_ANTES + (sinal.colunas - 1) * PASSO + PONTO + SOBRA_DEPOIS;
        return (
          <View key={i} style={{ width: tamanho * largura, height: tamanho * ALTURA_DO_NUMERO }}>
            {sinal.pontos.map(([coluna, linha]) => (
              <View
                key={`${coluna},${linha}`}
                style={{
                  position: 'absolute',
                  left: tamanho * (SOBRA_ANTES + coluna * PASSO),
                  bottom: tamanho * (SOBRA_ANTES + linha * PASSO),
                  width: tamanho * PONTO,
                  height: tamanho * PONTO,
                  backgroundColor: cor,
                }}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Alinhar pela linha de base põe o pé do quadro dos sinais no pé dos números.
  linha: { flexDirection: 'row', alignItems: 'baseline' },
  numero: { fontFamily: fontes.numero },
});
