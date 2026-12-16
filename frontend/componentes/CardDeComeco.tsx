import { Pressable, StyleSheet, Text, View } from 'react-native';

import { interpretar } from '../../backend/regras/parser';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Card } from './Card';
import { useDestaque } from '../contexto/AjustesContexto';

const EXEMPLO = 'estudar cálculo amanhã 19h';
const ITENS = ['Escreva a tarefa do seu jeito.', 'O app entende o dia e a hora.'];

interface Props {
  primeiraVez: boolean; // nunca houve tarefa; senão, só não há nada para focar agora
  aoCriar: (texto?: string) => void; // com texto, a Nova tarefa já abre preenchida
}

export function CardDeComeco({ primeiraVez, aoCriar }: Props) {
  const destaque = useDestaque();
  if (!primeiraVez) {
    return (
      <Card estilo={estilos.card}>
        <Text style={estilos.rotulo}>NADA PENDENTE</Text>
        <Text style={estilos.frase}>Nenhuma tarefa esperando foco. Qual é a próxima?</Text>
        <BotaoPrincipal rotulo="NOVA TAREFA" variante="destaque" aoPressionar={() => aoCriar()} />
      </Card>
    );
  }

  // O parser de verdade marca o exemplo: o que aparece aqui é o que a Nova tarefa vai entender.
  const marcas = interpretar(EXEMPLO, new Date()).tarefas[0].marcas;

  return (
    <Card estilo={estilos.card}>
      <Text style={estilos.rotulo}>COMECE POR AQUI</Text>
      <View style={estilos.lista}>
        {ITENS.map((item) => (
          <View key={item} style={estilos.item}>
            <View style={estilos.marca} />
            <Text style={estilos.textoDoItem}>{item}</Text>
          </View>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Experimentar: ${EXEMPLO}`} onPress={() => aoCriar(EXEMPLO)} style={estilos.exemplo}>
        <Text style={estilos.textoDoExemplo}>{EXEMPLO}</Text>
        <View style={estilos.pilulas}>
          {marcas.map((m) => (
            <Text key={m.inicio} style={[estilos.pilula, { backgroundColor: destaque }]}>{EXEMPLO.slice(m.inicio, m.fim)}</Text>
          ))}
        </View>
      </Pressable>
      <Text style={estilos.rotulo}>TOQUE NO EXEMPLO PARA TESTAR</Text>
      <BotaoPrincipal rotulo="CRIAR TAREFA" variante="destaque" aoPressionar={() => aoCriar()} />
    </Card>
  );
}

const estilos = StyleSheet.create({
  card: { gap: 12 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  frase: { fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.creme },
  textoDoItem: { flex: 1, fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.creme },
  lista: { gap: 6 },
  item: { flexDirection: 'row', gap: 8 },
  marca: { width: 4, height: 4, marginTop: 8, backgroundColor: cores.creme },
  exemplo: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: cores.bordaForte, backgroundColor: cores.fundo },
  textoDoExemplo: { fontFamily: fontes.texto, fontSize: 15, color: cores.creme },
  pilulas: { flexDirection: 'row', gap: 6 },
  pilula: {
    overflow: 'hidden', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 5,
    fontFamily: fontes.textoNegrito, fontSize: 10, color: cores.creme,
  },
});
