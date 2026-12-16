import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReservaDaNavegacao } from '../../../frontend/componentes/Navegacao';
import { Alternador } from '../../../frontend/componentes/Alternador';
import { CabecalhoDeTela } from '../../../frontend/componentes/CabecalhoDeTela';
import { Balao, type AlvoDoBalao } from '../../../frontend/componentes/Balao';
import { Card, corDoTextoNoCard } from '../../../frontend/componentes/Card';
import { DegradeDaNavegacao, DegradeNoTopo } from '../../../frontend/componentes/Degrades';
import { CardSemDados } from '../../../frontend/componentes/CardSemDados';
import { MapaDeFoco } from '../../../frontend/componentes/MapaDeFoco';
import { NumeroPixel } from '../../../frontend/componentes/NumeroPixel';
import { useEstatisticas } from '../../../frontend/hooks/useEstatisticas';
import { montarEstatisticas, textoDaComparacao, type Periodo } from '../../../backend/regras/estatisticas';
import { emHoras } from '../../../backend/regras/inicio';
import { tarefasParaFoco } from '../../../backend/regras/tarefas';
import { cores } from '../../../frontend/tema/cores';
import { espaco } from '../../../frontend/tema/espaco';
import { coresDasAtividades } from '../../../frontend/tema/paletas';
import { fontes } from '../../../frontend/tema/tipografia';
import { useAjustes } from '../../../frontend/contexto/AjustesContexto';

const PERIODOS: { valor: Periodo; rotulo: string; no: string }[] = [
  { valor: 'semana', rotulo: 'SEMANA', no: 'NA SEMANA' },
  { valor: 'mes', rotulo: 'MÊS', no: 'NO MÊS' },
];

const COMO_SE_CALCULA = [
  'Compara a estimativa inicial de cada tarefa com as sessões feitas.',
  'Diferença de até 1 sessão conta como acerto.',
  'Só entram tarefas concluídas que tiveram foco.',
  'Vale todo o período de uso, não só a semana ou o mês.',
];

// Menor que a distância do título ao topo da lista (~20 dp): em repouso não esmaece nada.
const ALTURA_DO_DEGRADE_NO_TOPO = 12;

export default function Estatisticas() {
  const insets = useSafeAreaInsets();
  const reserva = useReservaDaNavegacao();
  const { ajustes } = useAjustes();
  const dados = useEstatisticas();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [balao, setBalao] = useState<AlvoDoBalao | null>(null);
  const tela = useRef<ComponentRef<typeof View>>(null);
  const cardDasEstimativas = useRef<ComponentRef<typeof View>>(null);

  // Trocar de aba arrastando não deixa o balão aberto para trás.
  useFocusEffect(useCallback(() => () => setBalao(null), []));

  // Mede na hora do toque: a posição do card muda com a rolagem.
  const abrirBalao = () =>
    tela.current?.measureInWindow((_x, yDaTela, _l, alturaDaTela) =>
      cardDasEstimativas.current?.measureInWindow((_cx, y, _cl, altura) => setBalao({ topo: y - yDaTela, altura, alturaDaTela })),
    );

  if (!dados) return <View style={estilos.tela} />;

  const e = montarEstatisticas(periodo, dados.tarefas, dados.sessoes, ajustes.metaHorasDia, dados.agora);
  const textos = PERIODOS.find((p) => p.valor === periodo)!;
  const comparacao = textoDaComparacao(periodo, e.diferencaSeg);

  // Sem nenhum foco, um card só: os outros mostrariam uma fileira de zeros.
  if (!e.temFoco) {
    const rodando = dados.sessoes.some((s) => s.estado === 'ativa');
    const temTarefa = tarefasParaFoco(dados.tarefas.filter((t) => t.excluidaEm === null), dados.agora).length > 0;
    return (
      <View style={[estilos.tela, estilos.conteudo, { paddingTop: insets.top }]}>
        <CabecalhoDeTela titulo="ESTATÍSTICAS" estilo={estilos.cabecalho} />
        <CardSemDados
          semanas={e.mapa}
          rotuloDoBotao={rodando ? 'ABRIR FOCO' : temTarefa ? 'INICIAR FOCO' : 'CRIAR TAREFA'}
          aoPressionar={() => router.push(rodando || temTarefa ? '/foco' : '/nova-tarefa')}
        />
      </View>
    );
  }

  const maior = Math.max(1, ...e.principais.map((a) => a.segundos), e.outrasSeg);
  const barras = [
    ...e.principais.map((a) => ({ titulo: a.titulo, segundos: a.segundos, cor: a.cor === null ? cores.textoSecundario : coresDasAtividades[a.cor] })),
    ...(e.outrasSeg > 0 ? [{ titulo: 'Outras', segundos: e.outrasSeg, cor: cores.textoSecundario }] : []),
  ];

  return (
    <View ref={tela} collapsable={false} style={estilos.tela}>
      <ScrollView style={[estilos.tela, { marginTop: insets.top }]} contentContainerStyle={[estilos.conteudo, { paddingBottom: 16 + reserva }]}>
        <CabecalhoDeTela
          titulo="ESTATÍSTICAS"
          estilo={estilos.cabecalho}
          direita={<Alternador rotulo="Período" opcoes={PERIODOS} valor={periodo} aoMudar={setPeriodo} compacto />}
        />

        <Card variante="destaque" estilo={estilos.bloco}>
          <Text style={[estilos.rotulo, { color: corDoTextoNoCard.destaque }]}>FOCO {textos.no}</Text>
          <View style={estilos.valor}>
            <NumeroPixel valor={emHoras(e.focoSeg)} tamanho={44} cor={corDoTextoNoCard.destaque} />
            <Text style={[estilos.unidade, { color: corDoTextoNoCard.destaque }]}>/ {e.metaSeg / 3600}H</Text>
          </View>
          <View style={estilos.comparacao} accessible accessibilityLabel={comparacao.porExtenso}>
            {comparacao.etiqueta && (
              <Text style={[estilos.etiqueta, comparacao.mais ? estilos.etiquetaAMais : estilos.etiquetaAMenos]}>{comparacao.etiqueta}</Text>
            )}
            <Text style={estilos.restoDaComparacao}>{comparacao.resto}</Text>
          </View>
        </Card>

        <View style={estilos.grade}>
          {/* As duas colunas são Views iguais: assim os cards ficam com a mesma largura. */}
          <View style={estilos.coluna}>
            <Card estilo={estilos.indicador}>
              <Text style={estilos.rotulo}>POMODOROS</Text>
              <NumeroPixel valor={String(e.pomodoros)} tamanho={40} cor={cores.creme} />
            </Card>
          </View>
          <View ref={cardDasEstimativas} collapsable={false} style={estilos.coluna}>
            <Card
              estilo={estilos.indicador}
              rotulo={`Estimativas certas: ${e.estimativas ? `${e.estimativas.porcento} por cento` : 'sem dados'}; como é calculado`}
              aoPressionar={abrirBalao}
            >
              <Text style={estilos.rotulo}>ESTIMATIVAS</Text>
              <View style={estilos.ajuda}>
                <Text style={estilos.interrogacao}>?</Text>
              </View>
              {e.estimativas ? (
                <View style={estilos.valor}>
                  <NumeroPixel valor={String(e.estimativas.porcento)} tamanho={40} cor={cores.creme} />
                  <Text style={estilos.unidade}>% CERTAS</Text>
                </View>
              ) : (
                <Text style={estilos.semDados}>— SEM DADOS</Text>
              )}
            </Card>
          </View>
        </View>

        <Card estilo={estilos.bloco}>
          <View style={estilos.cabecalhoDoCard}>
            <Text style={estilos.rotulo}>ÚLTIMOS 6 MESES</Text>
            <Text style={estilos.rotulo}>SEQUÊNCIA · {e.sequencia} {e.sequencia === 1 ? 'DIA' : 'DIAS'}</Text>
          </View>
          <MapaDeFoco semanas={e.mapa} />
          <Text style={estilos.legenda}>Cada dia tem a cor da atividade em que você mais focou. Mais forte = mais horas.</Text>
        </Card>

        <Card estilo={estilos.bloco}>
          <Text style={estilos.rotulo}>ONDE FOI O TEMPO</Text>
          {barras.length === 0 && <Text style={estilos.legenda}>Sem sessões no período.</Text>}
          {barras.map((b) => (
            <View key={b.titulo} style={estilos.atividade} accessible accessibilityLabel={`${b.titulo}: ${emHoras(b.segundos)} horas`}>
              <View style={estilos.linhaDaAtividade}>
                <View style={[estilos.marca, { backgroundColor: b.cor }]} />
                <Text style={estilos.nome} numberOfLines={1}>{b.titulo}</Text>
                <Text style={estilos.unidade}>{emHoras(b.segundos)}H</Text>
              </View>
              <View style={estilos.trilho}>
                <View style={[estilos.barra, { width: `${(b.segundos / maior) * 100}%`, backgroundColor: b.cor }]} />
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
      <DegradeNoTopo altura={ALTURA_DO_DEGRADE_NO_TOPO} topo={insets.top} />
      <DegradeDaNavegacao />
      {balao && (
        // A seta aponta para o "?", no canto do card da direita.
        <Balao
          titulo="COMO ISSO É CALCULADO"
          itens={COMO_SE_CALCULA}
          alvo={balao}
          topoLivre={insets.top}
          centroDaSeta={22}
          aoFechar={() => setBalao(null)}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: espaco.tela, paddingTop: 0, paddingBottom: 16, gap: espaco.entreCards },
  // 8 dp sob a linha do título: o gap do conteúdo (12) é maior, então a diferença sai com margem negativa.
  cabecalho: { marginBottom: espaco.baixoDoCabecalho - espaco.entreCards },
  comparacao: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  etiqueta: { overflow: 'hidden', borderRadius: 11, borderWidth: 1, borderColor: cores.creme, paddingHorizontal: 8, paddingVertical: 2, fontFamily: fontes.textoNegrito, fontSize: 11 },
  etiquetaAMais: { backgroundColor: cores.creme, color: cores.textoSobreCreme },
  etiquetaAMenos: { color: cores.creme },
  restoDaComparacao: { flexShrink: 1, fontFamily: fontes.texto, fontSize: 10, letterSpacing: 1, color: cores.creme },
  bloco: { gap: 12 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  texto: { fontFamily: fontes.texto, fontSize: 12, lineHeight: 18, color: cores.creme },
  legenda: { fontFamily: fontes.texto, fontSize: 10, lineHeight: 15, color: cores.textoSecundario },
  valor: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  unidade: { fontFamily: fontes.texto, fontSize: 12, color: cores.textoSecundario },
  grade: { flexDirection: 'row', gap: 10 },
  indicador: { height: 100, justifyContent: 'space-between' },
  coluna: { flex: 1 },
  ajuda: { position: 'absolute', top: 10, right: 6, width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  interrogacao: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSecundario },
  semDados: { fontFamily: fontes.texto, fontSize: 14, color: cores.textoSecundario, marginBottom: 8 },
  cabecalhoDoCard: { flexDirection: 'row', justifyContent: 'space-between' },
  atividade: { gap: 6 },
  linhaDaAtividade: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  marca: { width: 10, height: 10, borderRadius: 3 },
  nome: { flex: 1, fontFamily: fontes.texto, fontSize: 12, color: cores.creme },
  trilho: { height: 4, borderRadius: 2, backgroundColor: cores.borda },
  barra: { height: 4, borderRadius: 2 },
});
