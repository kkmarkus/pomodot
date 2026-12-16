import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect, useNavigation } from 'expo-router';
import type { MaterialTopTabNavigationProp } from 'expo-router/js-top-tabs';

const LIMITE_DE_SEGURANCA_MS = 3000;

// Uma faixa que rola na horizontal (os chips de filtro) dentro de abas que também arrastam na
// horizontal: no começo ou no fim da faixa, o gesto "sobra" para as abas e a tela muda sem querer.
// Enquanto o dedo estiver na faixa, o arrasto das abas fica desligado; as abas continuam
// trocando pelo toque na cápsula e por arrasto fora da faixa.
export function useTravarArrastoDasAbas() {
  const navigation = useNavigation<MaterialTopTabNavigationProp<Record<string, undefined>>>();
  const travado = useRef(false);
  const limite = useRef<ReturnType<typeof setTimeout> | null>(null);

  const definir = useCallback(
    (valor: boolean) => {
      if (travado.current === valor) return;
      travado.current = valor;
      navigation.setOptions({ swipeEnabled: !valor });
    },
    [navigation],
  );

  const liberar = useCallback(() => {
    if (limite.current) clearTimeout(limite.current);
    limite.current = null;
    definir(false);
  }, [definir]);

  const travar = useCallback(() => {
    definir(true);
    // Depois que a faixa começa a rolar, o React Native cancela o toque e o "soltar" pode não
    // chegar: este limite garante que as abas nunca fiquem presas sem arrasto.
    if (limite.current) clearTimeout(limite.current);
    limite.current = setTimeout(liberar, LIMITE_DE_SEGURANCA_MS);
  }, [definir, liberar]);

  // Sair da tela com o dedo ainda na faixa deixaria as outras abas sem arrasto.
  useFocusEffect(useCallback(() => liberar, [liberar]));
  useEffect(() => liberar, [liberar]);

  return {
    // Para a View que envolve a faixa (recebe os toques que começam em qualquer ponto dela).
    aoTocarNaFaixa: { onTouchStart: travar, onTouchEnd: liberar, onTouchCancel: liberar },
    // Para o ScrollView da faixa: quando o dedo levanta depois de arrastar, o toque já foi cancelado.
    aoArrastarNaFaixa: { onScrollBeginDrag: travar, onScrollEndDrag: liberar },
  };
}
