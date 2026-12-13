import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Doto_800ExtraBold } from '@expo-google-fonts/doto';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { cores } from './src/tema/cores';
import { fontes } from './src/tema/tipografia';
import { paletas } from './src/tema/paletas';

// segura a tela de abertura até as fontes carregarem, senão o texto aparece
// primeiro na fonte do sistema e "pula" para a Space Mono
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontesProntas, erroFontes] = useFonts({ Doto_800ExtraBold, SpaceMono_400Regular, SpaceMono_700Bold });

  useEffect(() => {
    if (fontesProntas || erroFontes) SplashScreen.hideAsync();
  }, [fontesProntas, erroFontes]);

  if (!fontesProntas && !erroFontes) return null;

  // tela provisória da Etapa 0: só confirma fundo, fontes e tokens no aparelho
  return (
    <View style={estilos.tela}>
      <Text style={estilos.rotulo}>ETAPA 0 · SETUP</Text>
      <View style={[estilos.card, { backgroundColor: paletas[0].destaque }]}>
        <Text style={estilos.rotuloCard}>FOCO HOJE</Text>
        <View style={estilos.linhaValor}>
          <Text style={estilos.numero}>1.8</Text>
          <Text style={estilos.meta}>/ 4H</Text>
        </View>
      </View>
      <View style={estilos.card}>
        <Text style={estilos.rotuloSecundario}>SPACE MONO</Text>
        <Text style={estilos.texto}>Revisar slides do pitch</Text>
      </View>
      <StatusBar style="light" />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, padding: 16, paddingTop: 64, gap: 12 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  card: {
    backgroundColor: cores.card,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  rotuloCard: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.creme },
  rotuloSecundario: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  linhaValor: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  numero: { fontFamily: fontes.numero, fontSize: 44, color: cores.creme },
  meta: { fontFamily: fontes.texto, fontSize: 12, color: cores.creme },
  texto: { fontFamily: fontes.texto, fontSize: 16, color: cores.creme },
});
