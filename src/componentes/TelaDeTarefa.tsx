import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { router } from 'expo-router';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores } from '../tema/cores';
import { espaco } from '../tema/espaco';
import { CabecalhoDeTela } from './CabecalhoDeTela';
import { IconePixel } from './IconePixel';

// Moldura das telas Nova e Editar tarefa: cabeçalho, rolagem e rodapé preso acima do teclado.
interface Props {
  titulo: string;
  rodape: ReactNode;
  children: ReactNode;
  refDaRolagem?: Ref<ComponentRef<typeof ScrollView>>; // para a tela levar a pessoa até um ponto
}

export function TelaDeTarefa({ titulo, rodape, children, refDaRolagem }: Props) {
  const insets = useSafeAreaInsets();
  const [tecladoAberto, setTecladoAberto] = useState(false);

  // Com o teclado aberto, a altura dele já inclui a barra de navegação do Android.
  useEffect(() => {
    const abriu = Keyboard.addListener('keyboardDidShow', () => setTecladoAberto(true));
    const fechou = Keyboard.addListener('keyboardDidHide', () => setTecladoAberto(false));
    return () => {
      abriu.remove();
      fechou.remove();
    };
  }, []);

  return (
    // No Android em tela cheia a janela não encolhe com o teclado; o padding é nosso.
    <KeyboardAvoidingView behavior="padding" style={estilos.tela}>
      <View style={[estilos.cabecalho, { paddingTop: insets.top }]}>
        <CabecalhoDeTela
          titulo={titulo}
          direita={
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => router.back()} style={estilos.fechar}>
              <IconePixel nome="fechar" cor={cores.creme} />
            </Pressable>
          }
        />
      </View>
      <ScrollView ref={refDaRolagem} style={estilos.rolagem} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <View style={[estilos.rodape, { paddingBottom: 12 + (tecladoAberto ? 0 : insets.bottom) }]}>{rodape}</View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espaco.tela, paddingBottom: espaco.baixoDoCabecalho },
  // O X tem 19 dp de desenho no meio de uma área de 44: a margem negativa leva o desenho à margem de 16.
  fechar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
  rolagem: { flex: 1 },
  conteudo: { paddingHorizontal: espaco.tela, paddingBottom: 12, gap: espaco.entreCards },
  rodape: { paddingHorizontal: espaco.tela, paddingTop: 12, gap: 8 },
});
