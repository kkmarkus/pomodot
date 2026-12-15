import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Doto_800ExtraBold } from '@expo-google-fonts/doto';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';

import { AjustesProvider, useAjustesSalvos } from '../contexto/AjustesContexto';
import { BancoProvider, useAbrirBanco } from '../contexto/BancoContexto';
import { GatilhoDoStandby } from '../servicos/standby/GatilhoDoStandby';
import { restaurarTela } from '../servicos/standby/tela';
import { cores } from '../tema/cores';

// Segura a abertura até as fontes carregarem, senão o texto aparece primeiro na fonte
// do sistema e "pula" para a Space Mono.
SplashScreen.preventAutoHideAsync();

export default function LayoutRaiz() {
  const [fontesProntas, erroFontes] = useFonts({ Doto_800ExtraBold, SpaceMono_400Regular, SpaceMono_700Bold });
  const banco = useAbrirBanco();
  const ajustes = useAjustesSalvos(banco);
  const pronto = (fontesProntas || erroFontes) && banco !== null && ajustes !== null;

  useEffect(() => restaurarTela(), []);

  useEffect(() => {
    if (pronto) SplashScreen.hideAsync();
  }, [pronto]);

  if (!pronto || !banco || !ajustes) return null;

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
      </AjustesProvider>
    </BancoProvider>
  );
}
