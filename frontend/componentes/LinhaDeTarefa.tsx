import { Pressable, StyleSheet, Text, View } from 'react-native';

import { descricaoDoPrazo, ehLembrete, type TarefaDaLista } from '../../backend/regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import type { Data } from '../../backend/utils/datas';
import { IconePixel } from './IconePixel';
import { PontosDeProgresso } from './PontosDeProgresso';
import { SinoPixel } from './SinoPixel';
import { useDestaque } from '../contexto/AjustesContexto';

interface Props {
  tarefa: TarefaDaLista;
  feitas: number; // sessões que contam nesta tarefa
  hoje: Data;
  estaAtrasada: boolean;
  emFoco: boolean; // tem um pomodoro em andamento
  aoConcluir: () => void;
  aoAbrir: () => void;
  aoIniciarFoco: () => void;
}

export function LinhaDeTarefa({ tarefa, feitas, hoje, estaAtrasada, emFoco, aoConcluir, aoAbrir, aoIniciarFoco }: Props) {
  const prazo = descricaoDoPrazo(tarefa, hoje);
  const lembrete = ehLembrete(tarefa);

  const destaque = useDestaque();

  return (
    <View style={[estilos.linha, emFoco && { borderColor: destaque }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Concluir ${tarefa.titulo}`} onPress={aoConcluir} style={estilos.alvo}>
        <View style={estilos.circulo} />
      </Pressable>

      <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${tarefa.titulo}`} onPress={aoAbrir} style={estilos.texto}>
        <Text style={estilos.titulo}>{tarefa.titulo}</Text>
        <View style={estilos.detalhes}>
          {estaAtrasada && (
            <View style={estilos.selo}>
              <Text style={estilos.textoDoSelo}>ATRASADA</Text>
            </View>
          )}
          <View style={estilos.prazo}>
            <Text style={estilos.textoDoPrazo}>{prazo.texto}</Text>
            {prazo.hora && (
              <>
                <Text style={estilos.textoDoPrazo}>·</Text>
                <SinoPixel cor={cores.textoSecundario} />
                <Text style={estilos.textoDoPrazo}>{prazo.hora}</Text>
              </>
            )}
          </View>
        </View>
      </Pressable>

      {lembrete ? (
        <Text style={estilos.lembrete}>LEMBRETE</Text>
      ) : (
        <>
          <PontosDeProgresso estimativa={tarefa.estimativa} feitas={feitas} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Iniciar foco em ${tarefa.titulo}`} onPress={aoIniciarFoco} style={estilos.alvoDoPlay}>
            <IconePixel nome="play" cor={cores.creme} ponto={3} />
          </Pressable>
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    backgroundColor: cores.card,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 20,
  },
  alvo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  // O ▶ fica alinhado ao círculo da esquerda: a mesma distância da borda do card.
  alvoDoPlay: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -4 },
  circulo: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: cores.anel },
  texto: { flex: 1, minHeight: 44, justifyContent: 'center' },
  titulo: { fontFamily: fontes.texto, fontSize: 14, lineHeight: 18, color: cores.creme },
  detalhes: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  prazo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoDoPrazo: { fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
  selo: { backgroundColor: cores.creme, borderRadius: 4, paddingVertical: 2, paddingHorizontal: 5 },
  textoDoSelo: { fontFamily: fontes.textoNegrito, fontSize: 9, color: cores.textoSobreCreme },
  lembrete: { fontFamily: fontes.texto, fontSize: 9, letterSpacing: 1.5, color: cores.textoSecundario, paddingRight: 12 },
});
