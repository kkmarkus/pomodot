import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDestaque } from '../contexto/AjustesContexto';
import { quantidadeDeTracos, tracosAcesos } from '../../backend/regras/dial';
import { formatarTempo } from '../../backend/regras/pomodoro';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { DialDePontos } from './DialDePontos';
import { NumeroPixel } from './NumeroPixel';

interface Props {
  titulo: string;
  fase: string; // ex.: POMODORO · 2/4
  restanteSeg: number;
  duracaoSeg: number;
  pausada: boolean;
  chamada: ReactNode | null; // FOCO ou PAUSA CONCLUÍDA, no lugar do tempo
  aoAlternar: () => void;
  aoSair: () => void;
}

// O Standby em paisagem: dial à esquerda, tarefa e tempo à direita. Tocar no dial pausa; em
// qualquer outro lugar, sai.
export function TelaDeStandby({ titulo, fase, restanteSeg, duracaoSeg, pausada, chamada, aoAlternar, aoSair }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const destaque = useDestaque();
  const deitada = width > height; // até o giro terminar, só o preto

  const tamanho = Math.floor(Math.min(height - 48, width * 0.45));
  const fracao = duracaoSeg > 0 ? restanteSeg / duracaoSeg : 0;
  const total = quantidadeDeTracos(duracaoSeg);
  const acesos = tracosAcesos(fracao, total);
  const acabou = chamada !== null;

  return (
    <View style={estilos.tela}>
      <StatusBar hidden />
      {/* Atrás do conteúdo, e não em volta: senão o leitor de tela veria a tela como um botão só. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={aoSair} accessibilityRole="button" accessibilityLabel="Sair do standby" />
      {deitada && (
        <View style={[estilos.conteudo, { paddingLeft: Math.max(insets.left, 32), paddingRight: Math.max(insets.right, 32) }]} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pausada ? 'Retomar o tempo' : 'Pausar o tempo'}
            disabled={acabou}
            onPress={aoAlternar}
            style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }}
          >
            <DialDePontos tamanho={tamanho} fracao={fracao} duracaoSeg={duracaoSeg} apagado={pausada || acabou} />
          </Pressable>

          <View style={[estilos.textos, acabou && estilos.textosComChamada]} pointerEvents="box-none">
            <Text style={estilos.rotulo}>TAREFA ATUAL</Text>
            <Text style={estilos.titulo} numberOfLines={3}>{titulo}</Text>
            <Text style={[estilos.rotulo, estilos.fase]}>{pausada ? `${fase} · PAUSADO` : fase}</Text>
            {chamada ?? (
              <View style={estilos.tempo}>
                <NumeroPixel
                  valor={formatarTempo(restanteSeg)}
                  tamanho={56}
                  cor={pausada ? cores.decorativo : destaque}
                  rotulo={`${formatarTempo(restanteSeg)}${pausada ? ', pausado' : ''}`}
                />
                <View style={[estilos.minutos, pausada && estilos.apagado]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  {Array.from({ length: total }, (_, i) => (
                    <View key={i} style={[estilos.minuto, { backgroundColor: i < acesos ? destaque : cores.trilho }]} />
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  // O par dial + texto fica no meio da tela, em vez de colado à esquerda.
  conteudo: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 56 },
  textos: { flexShrink: 1, maxWidth: 360, gap: 6 },
  // O card de FOCO/PAUSA CONCLUÍDA precisa da largura toda: com a de um texto curto, os dois botões se espremem.
  textosComChamada: { width: 360 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  titulo: { fontFamily: fontes.texto, fontSize: 26, lineHeight: 34, color: cores.textoClaro },
  fase: { marginTop: 18 },
  tempo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  minutos: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 3, minWidth: 120 },
  minuto: { width: 4, height: 4, borderRadius: 2 },
  apagado: { opacity: 0.45 },
});
