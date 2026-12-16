import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DadosTarefa } from '../../backend/dados/tarefasRepositorio';
import { descricaoDoPrazo } from '../../backend/regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import type { Data } from '../../backend/utils/datas';
import { Card } from './Card';
import { useDestaque } from '../contexto/AjustesContexto';

interface Props {
  rascunho: Required<DadosTarefa>;
  hoje: Data;
  aberto: boolean;
  aoAlternar: () => void;
}

// Uma linha da revisão, fechada: o que vai ser salvo, em duas linhas de texto.
export function CardDeLinha({ rascunho, hoje, aberto, aoAlternar }: Props) {
  const destaque = useDestaque();
  const { texto: prazo } = descricaoDoPrazo(rascunho, hoje);
  const { titulo, prazoHora, estimativa } = rascunho;
  const resumo = [
    prazo === '—' ? 'SEM PRAZO' : prazo,
    prazoHora,
    estimativa === 0 ? 'LEMBRETE' : `${estimativa} POMODORO${estimativa > 1 ? 'S' : ''}`,
  ].filter(Boolean).join(' · ');

  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberto }} onPress={aoAlternar}>
      <Card estilo={[estilos.card, aberto && { borderColor: destaque }]}>
        <View style={estilos.textos}>
          <Text style={estilos.titulo}>{titulo || 'Falta dizer o que fazer'}</Text>
          <Text style={estilos.resumo}>{resumo}</Text>
        </View>
        <Text style={estilos.acao}>{aberto ? 'FECHAR' : 'EDITAR'}</Text>
      </Card>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  textos: { flex: 1, gap: 4 },
  titulo: { fontFamily: fontes.texto, fontSize: 16, color: cores.creme },
  resumo: { fontFamily: fontes.texto, fontSize: 10, letterSpacing: 1, color: cores.textoSecundario },
  acao: { fontFamily: fontes.textoNegrito, fontSize: 10, letterSpacing: 1, color: cores.textoSecundario },
});
