import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CabecalhoDeTela } from '../../frontend/componentes/CabecalhoDeTela';
import { IconePixel } from '../../frontend/componentes/IconePixel';
import { licencas } from '../../frontend/licencas/textos';
import { cores } from '../../frontend/tema/cores';
import { espaco } from '../../frontend/tema/espaco';
import { fontes } from '../../frontend/tema/tipografia';

// Os arquivos vêm quebrados em 72 colunas, o que na tela deixa linhas pela metade: junta cada
// parágrafo (o texto não muda), tira as réguas de traços e mantém os títulos em linha própria.
const paragrafos = (texto: string): string =>
  texto
    .replace(/^-{5,}$/gm, '')
    .split(/\n\s*\n/)
    .map((p) => {
      const [primeira, ...resto] = p.trim().split('\n').map((linha) => linha.trim());
      const ehTitulo = resto.length > 0 && !/[a-z]/.test(primeira);
      return ehTitulo ? `${primeira}\n${resto.join(' ')}` : [primeira, ...resto].join(' ');
    })
    .filter(Boolean)
    .join('\n\n');

export default function Licencas() {
  const insets = useSafeAreaInsets();
  return (
    <View style={estilos.tela}>
      <View style={[estilos.cabecalho, { paddingTop: insets.top }]}>
        <CabecalhoDeTela
          titulo="LICENÇAS"
          direita={
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => router.back()} style={estilos.fechar}>
              <IconePixel nome="fechar" cor={cores.creme} />
            </Pressable>
          }
        />
      </View>
      <ScrollView contentContainerStyle={[estilos.conteudo, { paddingBottom: insets.bottom + 24 }]}>
        {licencas.map((l) => (
          <View key={l.fonte} style={estilos.bloco}>
            <Text style={estilos.fonte}>FONTE {l.fonte.toUpperCase()}</Text>
            <Text style={estilos.texto}>{paragrafos(l.texto)}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espaco.tela, paddingBottom: espaco.baixoDoCabecalho },
  fechar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
  conteudo: { paddingHorizontal: espaco.tela, gap: 24 },
  bloco: { gap: 8 },
  fonte: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1.5, color: cores.creme },
  texto: { fontFamily: fontes.texto, fontSize: 11, lineHeight: 17, color: cores.textoSecundario },
});
