import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { cores } from '../tema/cores';
import { useDestaque } from '../contexto/AjustesContexto';

export type VarianteDoCard = 'padrao' | 'destaque' | 'creme';

// RN não herda cor de texto como o CSS: quem põe texto dentro do card usa esta tabela,
// que já vem conferida no teste de contraste.
export const corDoTextoNoCard: Record<VarianteDoCard, string> = {
  padrao: cores.creme,
  destaque: cores.creme,
  creme: cores.textoSobreCreme,
};

interface Props {
  children: ReactNode;
  variante?: VarianteDoCard;
  // Com `aoPressionar` o card vira botão (e exige um nome para o leitor de tela).
  aoPressionar?: () => void;
  rotulo?: string;
  estilo?: StyleProp<ViewStyle>;
}

export function Card({ children, variante = 'padrao', aoPressionar, rotulo, estilo }: Props) {
  const destaque = useDestaque();
  const aparencia = [estilos.base, variantes[variante], variante === 'destaque' && { backgroundColor: destaque, borderColor: destaque }, estilo];
  if (!aoPressionar) return <View style={aparencia}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoPressionar} style={({ pressed }) => [aparencia, pressed && estilos.pressionado]}>
      {children}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: { borderRadius: 20, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 16 },
  pressionado: { opacity: 0.85 },
});

const variantes = StyleSheet.create({
  padrao: { backgroundColor: cores.card, borderColor: cores.borda },
  destaque: {},
  creme: { backgroundColor: cores.creme, borderColor: cores.creme },
});
