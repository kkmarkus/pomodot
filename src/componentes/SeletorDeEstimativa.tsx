import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ESTIMATIVA_MAXIMA, limitarEstimativa, minutosEstimados } from '../regras/novaTarefa';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { CardDeCampo } from './CardDeCampo';
import { IconePixel } from './IconePixel';
import { useAjustes } from '../contexto/AjustesContexto';

export function SeletorDeEstimativa({ valor, aoMudar }: { valor: number; aoMudar: (n: number) => void }) {
  const { ajustes } = useAjustes();
  const passo = (delta: number, rotulo: string, icone: 'mais' | 'menos') => {
    const desabilitado = limitarEstimativa(valor + delta) === valor;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        accessibilityState={{ disabled: desabilitado }}
        disabled={desabilitado}
        onPress={() => aoMudar(valor + delta)}
        style={[estilos.passo, desabilitado && estilos.desabilitado]}
      >
        <IconePixel nome={icone} cor={cores.creme} />
      </Pressable>
    );
  };

  return (
    <CardDeCampo rotulo="POMODOROS" largo>
      <View style={estilos.linha}>
        {passo(-1, 'Menos um pomodoro', 'menos')}
        <View style={estilos.centro} accessibilityLiveRegion="polite">
          <Text style={estilos.numero} accessibilityLabel={`${valor} de ${ESTIMATIVA_MAXIMA} pomodoros`}>{valor}</Text>
          <Text style={estilos.detalhe}>{valor ? `≈ ${minutosEstimados(valor, ajustes.focoMin)} MIN` : 'SÓ LEMBRETE'}</Text>
        </View>
        {passo(1, 'Mais um pomodoro', 'mais')}
      </View>
    </CardDeCampo>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, alignItems: 'center', justifyContent: 'center' },
  desabilitado: { opacity: 0.35 },
  centro: { alignItems: 'center', gap: 2 },
  numero: { fontFamily: fontes.numero, fontSize: 26, color: cores.creme },
  detalhe: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario },
});
