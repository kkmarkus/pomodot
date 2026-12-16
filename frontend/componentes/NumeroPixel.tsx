import { StyleSheet, Text, View } from 'react-native';

import { pontosDoDigito, temDesenho } from '../../backend/regras/digitosPixel';
import { fontes } from '../tema/tipografia';

// Cada ponto mede 0,082 do tamanho e a grade anda de 0,1 em 0,1 (a mesma da fonte Doto).
const PONTO = 0.082;
const PASSO = 0.1;
const ALTURA_DO_NUMERO = 0.7;
// Os números não são centrados no próprio espaço (sobra 0,009 antes e 0,109 depois). Os sinais
// ocupam colunas com as mesmas sobras, e o vão fica igual dos dois lados.
const SOBRA_ANTES = 0.009;
const SOBRA_DEPOIS = 0.109;

// Os ":" e a "," da Doto saem como borrões na tela; aqui são desenhados na grade dos números.
// Cada ponto é [coluna, linha], com a linha 0 apoiada na base dos números e a -1 abaixo dela.
const SINAIS: Record<string, { colunas: number; pontos: [number, number][] }> = {
  ':': { colunas: 1, pontos: [[0, 4], [0, 2]] },
  ',': { colunas: 2, pontos: [[1, 0], [0, -1]] },
};

interface Props {
  valor: string; // números com ":" ou ",", como "18:50" e "4,6"
  tamanho: number; // tamanho dos números (o da fonte Doto, de onde saem as medidas)
  cor: string;
  rotulo?: string; // para o leitor de tela; sem ele, lê o próprio valor
  centrado?: boolean; // o número está no meio da tela, e não encostado à esquerda
}

// Tudo é desenhado na grade, dígitos e sinais: a caixa do número tem sempre a altura do desenho e a
// base apoiada na linha de base, qualquer que seja o valor (ver regras/digitosPixel.ts).
export function NumeroPixel({ valor, tamanho, cor, rotulo = valor, centrado = false }: Props) {
  return (
    // Centrado: compensa a sobra desigual dos números, para o desenho (e não a caixa) ficar no meio.
    <View
      style={[estilos.linha, centrado && { paddingLeft: tamanho * (SOBRA_DEPOIS - SOBRA_ANTES) }]}
      accessible
      accessibilityLabel={rotulo}
    >
      {[...valor].map((c, i) => {
        const sinal = temDesenho(c) ? { colunas: 5, pontos: pontosDoDigito(c) } : SINAIS[c];
        if (!sinal) {
          // Um caractere sem desenho na grade (não deveria acontecer): cai para a fonte.
          return (
            <Text key={i} style={[estilos.numero, { fontSize: tamanho, color: cor }]} allowFontScaling={false}>
              {c}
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
