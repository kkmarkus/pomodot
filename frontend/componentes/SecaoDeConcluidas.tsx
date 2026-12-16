import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tempoDesde, type TarefaDaLista } from '../../backend/regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';

interface Props {
  tarefas: TarefaDaLista[];
  agora: Date;
  aberta: boolean;
  aoAlternar: () => void;
  aoReabrir: (id: number) => void;
  // Quando é a própria lista do filtro CONCLUÍDAS, não há o que recolher.
  semCabecalho?: boolean;
}

export function SecaoDeConcluidas({ tarefas, agora, aberta, aoAlternar, aoReabrir, semCabecalho = false }: Props) {
  const destaque = useDestaque();
  if (tarefas.length === 0) return null;
  const mostrar = aberta || semCabecalho;

  return (
    <View style={estilos.secao}>
      {!semCabecalho && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: aberta }}
          onPress={aoAlternar}
          style={estilos.cabecalho}
        >
          <Text style={estilos.rotulo}>CONCLUÍDAS · {tarefas.length}</Text>
          <Text style={estilos.direita}>ÚLTIMAS 72H {aberta ? '⌃' : '⌄'}</Text>
        </Pressable>
      )}
      {mostrar &&
        tarefas.map((t) => (
          <View key={t.id} style={estilos.linha}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Reabrir ${t.titulo}`} onPress={() => aoReabrir(t.id)} style={estilos.alvo}>
              <View style={[estilos.marca, { backgroundColor: destaque }]}>
                <Text style={estilos.check}>✓</Text>
              </View>
            </Pressable>
            <Text style={estilos.titulo}>{t.titulo}</Text>
            <Text style={estilos.quando}>{t.concluidaEm ? tempoDesde(t.concluidaEm, agora) : ''}</Text>
          </View>
        ))}
      {mostrar && <Text style={estilos.nota}>Depois de 72h somem da lista. O tempo focado continua nas estatísticas.</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: 6 },
  cabecalho: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  direita: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, opacity: 0.75 },
  alvo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  marca: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  check: { fontFamily: fontes.texto, fontSize: 11, color: cores.creme },
  titulo: { flex: 1, fontFamily: fontes.texto, fontSize: 13, color: cores.textoClaro, textDecorationLine: 'line-through' },
  quando: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario, paddingRight: 8 },
  nota: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario, paddingHorizontal: 4 },
});
