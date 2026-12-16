import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { Sessao } from '../../backend/dados/sessoesRepositorio';
import { duracaoDaFase, fimDoDia, focoEsperandoPausa, formatarTempo, inicioDoDia, NOME_DA_FASE, posicaoNoCiclo, proximaPausa, restanteSeg, venceu } from '../../backend/regras/pomodoro';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Card } from './Card';
import { CardDeComeco } from './CardDeComeco';
import { DialDePontos } from './DialDePontos';
import { NumeroPixel } from './NumeroPixel';
import { useAjustes } from '../contexto/AjustesContexto';

interface Props {
  sessoes: Sessao[];
  titulo: string; // da tarefa do pomodoro em andamento, ou do que espera a pausa
  comeco: { primeiraVez: boolean } | null; // não há tarefa para focar
  aoCriar: (texto?: string) => void;
  aoIniciarPausa: (tarefaId: number) => void;
  aoAbrir: () => void; // leva ao Foco, com ou sem sessão
}

export function CardDoPomodoro({ sessoes, titulo, comeco, aoCriar, aoIniciarPausa, aoAbrir }: Props) {
  const { ajustes } = useAjustes();
  const ativa = sessoes.find((s) => s.estado === 'ativa');
  const [agora, setAgora] = useState(() => new Date());
  const rodando = !!ativa && !ativa.pausadoDesde;

  // Só redesenha enquanto a aba está à vista; o tempo vem dos horários gravados.
  useFocusEffect(
    useCallback(() => {
      setAgora(new Date());
      if (!rodando) return;
      const id = setInterval(() => setAgora(new Date()), 500);
      return () => clearInterval(id);
    }, [rodando]),
  );

  const doDia = sessoes.filter((s) => s.inicio >= inicioDoDia(agora) && s.inicio < fimDoDia(agora));
  const pendente = focoEsperandoPausa(sessoes, agora);

  if (pendente) {
    const pausa = proximaPausa(doDia, ajustes);
    return (
      <Card estilo={estilos.semSessao}>
        <View style={estilos.textos}>
          <Text style={estilos.rotulo}>FOCO CONCLUÍDO</Text>
          <Text style={estilos.frase} numberOfLines={2}>{titulo}</Text>
          <Text style={estilos.frase}>
            Hora da {NOME_DA_FASE[pausa].toLowerCase()} de {duracaoDaFase(pausa, ajustes) / 60} min.
          </Text>
        </View>
        <BotaoPrincipal rotulo="INICIAR PAUSA" variante="destaque" aoPressionar={() => aoIniciarPausa(pendente.tarefaId)} />
      </Card>
    );
  }

  if (!ativa && comeco) return <CardDeComeco primeiraVez={comeco.primeiraVez} aoCriar={aoCriar} />;

  if (!ativa) {
    return (
      <Card estilo={estilos.semSessao}>
        <View style={estilos.textos}>
          <Text style={estilos.rotulo}>POMODORO</Text>
          <Text style={estilos.frase}>Nenhuma sessão ativa. Escolha uma tarefa e comece.</Text>
        </View>
        <BotaoPrincipal rotulo="INICIAR FOCO" variante="destaque" aoPressionar={aoAbrir} />
      </Card>
    );
  }

  const acabou = venceu(ativa, agora);
  const restante = Math.ceil(restanteSeg(ativa, agora));
  const situacao = acabou
    ? ativa.fase === 'foco' ? 'FOCO CONCLUÍDO' : 'PAUSA CONCLUÍDA'
    : ativa.pausadoDesde ? 'PAUSADO' : 'TOQUE PARA ABRIR';

  return (
    <Card aoPressionar={aoAbrir} rotulo={`Abrir o foco em andamento, ${formatarTempo(restante)}`} estilo={estilos.comSessao}>
      <DialDePontos tamanho={128} fracao={restante / ativa.duracaoPlanejadaSeg} duracaoSeg={ativa.duracaoPlanejadaSeg} apagado={ativa.pausadoDesde !== null} />
      <View style={estilos.textos}>
        <Text style={estilos.rotulo}>
          {NOME_DA_FASE[ativa.fase]} · {posicaoNoCiclo(doDia, ativa, ajustes)}/{ajustes.ciclosAteALonga}
        </Text>
        <NumeroPixel valor={formatarTempo(restante)} tamanho={36} cor={ativa.pausadoDesde ? cores.decorativo : cores.creme} />
        <Text style={estilos.frase} numberOfLines={2}>{titulo}</Text>
        <Text style={estilos.rotulo}>{situacao}</Text>
      </View>
    </Card>
  );
}

const estilos = StyleSheet.create({
  semSessao: { gap: 14 },
  comSessao: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  textos: { flexShrink: 1, gap: 6 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  frase: { fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.creme },
});
