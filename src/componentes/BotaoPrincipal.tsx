import { Pressable, StyleSheet, Text } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';

// principal: a ação da tela (creme) · secundario: cancelar e afins (só contorno) · destaque: ação com a cor do app
// sobreCreme: o secundário dentro de um card creme
export type VarianteDoBotao = 'principal' | 'secundario' | 'destaque' | 'sobreCreme';

interface Props {
  rotulo: string;
  aoPressionar: () => void;
  variante?: VarianteDoBotao;
  desabilitado?: boolean;
}

export function BotaoPrincipal({ rotulo, aoPressionar, variante = 'principal', desabilitado = false }: Props) {
  const destaque = useDestaque();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.base, botoes[variante], variante === 'destaque' && { backgroundColor: destaque }, desabilitado && estilos.desabilitado, pressed && estilos.pressionado]}
    >
      <Text style={[estilos.rotulo, textos[variante]]}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  rotulo: { letterSpacing: 1 },
  desabilitado: { opacity: 0.4 },
  pressionado: { opacity: 0.85 },
});

const botoes = StyleSheet.create({
  principal: { height: 52, borderRadius: 26, backgroundColor: cores.creme },
  secundario: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: cores.bordaForte },
  destaque: { height: 52, borderRadius: 26 },
  sobreCreme: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: cores.textoSobreCreme },
});

const textos = StyleSheet.create({
  principal: { fontFamily: fontes.textoNegrito, fontSize: 14, color: cores.textoSobreCreme },
  secundario: { fontFamily: fontes.texto, fontSize: 13, color: cores.creme },
  destaque: { fontFamily: fontes.textoNegrito, fontSize: 13, color: cores.creme },
  sobreCreme: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSobreCreme },
});
