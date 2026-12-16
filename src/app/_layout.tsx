import { useCallback, useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Doto_800ExtraBold } from '@expo-google-fonts/doto';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';

import { Abertura } from '../componentes/Abertura';
import { AjustesProvider, useAjustesSalvos } from '../contexto/AjustesContexto';
import { BancoProvider, useAbrirBanco } from '../contexto/BancoContexto';
import { GatilhoDoSom } from '../servicos/som/GatilhoDoSom';
import { GatilhoDoStandby } from '../servicos/standby/GatilhoDoStandby';
import { restaurarTela } from '../servicos/standby/tela';
import { cores } from '../tema/cores';
import { corDaPaleta } from '../tema/paletas';

// A abertura nativa só mostra o preto: assim que o app monta, a tela de Abertura (um anel de pontos
// girando, sem fontes) assume e fica até o app estar pronto, senão o texto aparece primeiro na
// fonte do sistema e "pula" para a Space Mono.
SplashScreen.preventAutoHideAsync();

export default function LayoutRaiz() {
  const [fontesProntas, erroFontes] = useFonts({ Doto_800ExtraBold, SpaceMono_400Regular, SpaceMono_700Bold });
  const banco = useAbrirBanco();
  const ajustes = useAjustesSalvos(banco);
  const pronto = (fontesProntas || erroFontes) && banco !== null && ajustes !== null;
  const [aberturaAcabou, setAberturaAcabou] = useState(false);
  const aoTerminarAbertura = useCallback(() => setAberturaAcabou(true), []);

  useEffect(() => restaurarTela(), []);

  // A abertura nativa (preto) só sai quando os ajustes chegam, para a Abertura já nascer na cor
  // de destaque escolhida, sem trocar de cor no meio da animação.
  const aberturaPodeComecar = ajustes !== null;
  useEffect(() => {
    if (aberturaPodeComecar) SplashScreen.hideAsync();
  }, [aberturaPodeComecar]);

  const abertura = ajustes && !aberturaAcabou && (
    <Abertura cor={corDaPaleta(ajustes.corDeDestaque)} pronto={!!pronto} aoTerminar={aoTerminarAbertura} />
  );
  if (!pronto || !banco || !ajustes) {
    return (
      <>
        <StatusBar style="light" />
        {abertura}
      </>
    );
  }

  return (
    <BancoProvider value={banco}>
      <AjustesProvider banco={banco} iniciais={ajustes}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }}>
          <Stack.Screen name="(abas)" />
          <Stack.Screen name="nova-tarefa" />
          <Stack.Screen name="foco" options={{ animation: 'fade' }} />
          <Stack.Screen name="resumo" />
          <Stack.Screen name="licencas" />
          <Stack.Screen name="galeria" />
        </Stack>
        <GatilhoDoStandby />
        <GatilhoDoSom />
        {abertura}
      </AjustesProvider>
    </BancoProvider>
  );
}
