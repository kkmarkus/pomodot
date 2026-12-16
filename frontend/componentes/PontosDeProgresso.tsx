import { StyleSheet, Text, View } from 'react-native';

import { modeloDePontos } from '../../backend/regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';

const COR: Record<'vazio' | 'extra', string> = {
  vazio: cores.pontoVazio,
  extra: cores.creme, // sessões além do estimado
};

// Fileira de pomodoros: o contador (ex.: 2/4, 13/3) e até 8 pontos. A regra de quantos pontos
// aparecem e de qual cor está em regras/tarefas.ts; aqui só se desenha.
export function PontosDeProgresso({ estimativa, feitas }: { estimativa: number; feitas: number }) {
  const destaque = useDestaque();
  const { pontos, excedente } = modeloDePontos(estimativa, feitas);
  return (
    <View style={estilos.coluna} accessible accessibilityLabel={`${feitas} de ${estimativa} pomodoros`}>
      <Text style={estilos.contador}>{feitas}/{estimativa}</Text>
      <View style={estilos.fileira}>
        {pontos.map((estado, i) => (
          <View key={i} style={[estilos.ponto, { backgroundColor: estado === 'feito' ? destaque : COR[estado] }]} />
        ))}
        {excedente > 0 && <Text style={estilos.excedente}>+{excedente}</Text>}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  coluna: { alignItems: 'flex-end', gap: 6 },
  contador: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario },
  fileira: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ponto: { width: 6, height: 6, borderRadius: 3 },
  excedente: { fontFamily: fontes.texto, fontSize: 9, color: cores.textoSecundario },
});
