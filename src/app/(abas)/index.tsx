import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReservaDaNavegacao } from '../../../frontend/componentes/Navegacao';
import { CardDeAtraso } from '../../../frontend/componentes/CardDeAtraso';
import { CardDoPomodoro } from '../../../frontend/componentes/CardDoPomodoro';
import { CabecalhoDeTela } from '../../../frontend/componentes/CabecalhoDeTela';
import { Card, corDoTextoNoCard } from '../../../frontend/componentes/Card';
import { DegradeDaNavegacao, DegradeNoTopo } from '../../../frontend/componentes/Degrades';
import { IconePixel } from '../../../frontend/componentes/IconePixel';
import { NumeroPixel } from '../../../frontend/componentes/NumeroPixel';
import { useInicio } from '../../../frontend/hooks/useInicio';
import { useTravarArrastoDasAbas } from '../../../frontend/hooks/useTravarArrastoDasAbas';
import { avisoDeAtrasadas, avisoFoiDispensado, cabecalho, emHoras, semanaDeFoco, sequenciaDeDias } from '../../../backend/regras/inicio';
import { contagemDeHoje, descricaoDoPrazo, tarefasParaFoco } from '../../../backend/regras/tarefas';
import { cores } from '../../../frontend/tema/cores';
import { espaco } from '../../../frontend/tema/espaco';
import { fontes } from '../../../frontend/tema/tipografia';
import { hojeDe } from '../../../backend/utils/datas';
import { useAjustes, useDestaque } from '../../../frontend/contexto/AjustesContexto';

const ALTURA_DAS_BARRAS = 96;
const PISO_DA_ESCALA_SEG = 2 * 3600; // um dia curto não vira uma barra cheia

// Menor que a distância do título ao topo da lista (~20 dp): em repouso não esmaece nada.
const ALTURA_DO_DEGRADE_NO_TOPO = 12;

export default function Inicio() {
  const insets = useSafeAreaInsets();
  const reserva = useReservaDaNavegacao();
  const { ajustes } = useAjustes();
  const destaque = useDestaque();
  const { dados, dispensadas, dispensarAviso, iniciarPausa } = useInicio();
  const { aoTocarNaFaixa } = useTravarArrastoDasAbas();

  if (!dados) return <View style={estilos.tela} />;

  const { agora, tarefas, sessoes, titulo, temHistorico } = dados;
  const hoje = hojeDe(agora);
  const { data, saudacao } = cabecalho(agora);
  const feitas = contagemDeHoje(tarefas, agora);
  const semana = semanaDeFoco(sessoes, hoje);
  const focoHoje = semana.find((d) => d.ehHoje)!.segundos;
  const escala = Math.max(PISO_DA_ESCALA_SEG, ...semana.map((d) => d.segundos));
  const sequencia = sequenciaDeDias(sessoes, hoje);
  const aviso = avisoDeAtrasadas(tarefas, agora);
  const mostrarAviso = ajustes.avisos && aviso !== null && !avisoFoiDispensado(dispensadas, aviso.ids);

  return (
    <View style={estilos.tela}>
      <ScrollView style={[estilos.tela, { marginTop: insets.top }]} contentContainerStyle={[estilos.conteudo, { paddingBottom: 16 + reserva }]}>
        <CabecalhoDeTela titulo={saudacao} estilo={estilos.cabecalho} direita={<Text style={estilos.rotulo}>{data}</Text>} />

        {mostrarAviso && (
          <CardDeAtraso
            key={aviso.ids.join()}
            titulo={`${aviso.quantidade} TAREFA${aviso.quantidade > 1 ? 'S ATRASADAS' : ' ATRASADA'}`}
            detalhe={`${aviso.maisUrgente.titulo} · venceu ${descricaoDoPrazo({ ...aviso.maisUrgente, recorrencia: null, prazoHora: null }, hoje).texto.toLowerCase()}`}
            aoAbrir={() => router.navigate('/tarefas')}
            aoDispensar={() => dispensarAviso(aviso.ids)}
            travaDasAbas={aoTocarNaFaixa}
          />
        )}

        <View style={estilos.grade}>
          <Card variante="destaque" estilo={estilos.indicador} rotulo={`Foco de hoje: ${emHoras(focoHoje)} de ${ajustes.metaHorasDia} horas; abrir estatísticas`} aoPressionar={() => router.navigate('/estatisticas')}>
            <Text style={[estilos.rotulo, { color: corDoTextoNoCard.destaque }]}>FOCO HOJE</Text>
            <View style={estilos.valor}>
              <NumeroPixel valor={emHoras(focoHoje)} tamanho={44} cor={corDoTextoNoCard.destaque} />
              <Text style={[estilos.unidade, { color: corDoTextoNoCard.destaque }]}>/ {ajustes.metaHorasDia}H</Text>
            </View>
          </Card>
          <Card estilo={estilos.indicador} rotulo={`Tarefas de hoje: ${feitas.feitas} de ${feitas.total} feitas; abrir a lista`} aoPressionar={() => router.navigate('/tarefas')}>
            <Text style={estilos.rotulo}>TAREFAS</Text>
            <View style={estilos.valor}>
              <NumeroPixel valor={String(feitas.feitas)} tamanho={44} cor={cores.creme} />
              <Text style={estilos.unidade}>/ {feitas.total}</Text>
            </View>
          </Card>
        </View>

        <CardDoPomodoro
          sessoes={sessoes}
          titulo={titulo}
          comeco={tarefasParaFoco(tarefas, agora).length === 0 ? { primeiraVez: !temHistorico } : null}
          aoCriar={(texto) => router.push({ pathname: '/nova-tarefa', params: texto ? { texto } : {} })}
          aoAbrir={() => router.push('/foco')}
          aoIniciarPausa={(tarefaId) => void iniciarPausa(tarefaId).then(() => router.push('/foco'), (erro) => console.error(erro))}
        />

        <View style={estilos.grade}>
          <Card estilo={estilos.indicador}>
            <Text style={estilos.rotulo}>SEQUÊNCIA</Text>
            <View style={estilos.valor}>
              <NumeroPixel valor={String(sequencia)} tamanho={44} cor={cores.creme} />
              <Text style={estilos.unidade}>{sequencia === 1 ? 'DIA' : 'DIAS'}</Text>
            </View>
          </Card>
          <Card variante="creme" estilo={estilos.indicador} rotulo="Nova tarefa" aoPressionar={() => router.push('/nova-tarefa')}>
            <View style={estilos.mais}>
              <IconePixel nome="mais" cor={cores.creme} />
            </View>
            <Text style={estilos.novaTarefa}>NOVA{'\n'}TAREFA</Text>
          </Card>
        </View>

        <Card estilo={estilos.semana}>
          <View style={estilos.totalDaSemana}>
            <Text style={estilos.rotulo}>ESTA SEMANA</Text>
            <View style={estilos.total}>
              <NumeroPixel valor={emHoras(semana.reduce((total, d) => total + d.segundos, 0))} tamanho={40} cor={cores.creme} />
              <Text style={estilos.unidade}>/ {ajustes.metaHorasDia * 5}H</Text>
            </View>
          </View>
          <View style={estilos.barras}>
            {semana.map((d) => (
              <View key={d.iso} style={estilos.coluna} accessible accessibilityLabel={`${d.iso}: ${emHoras(d.segundos)} horas`}>
                <View
                  style={[
                    estilos.barra,
                    { height: Math.max(4, Math.round((d.segundos / escala) * ALTURA_DAS_BARRAS)) },
                    d.segundos > 0 && estilos.barraComFoco,
                    d.ehHoje && { backgroundColor: destaque },
                  ]}
                />
                <Text style={estilos.letra}>{d.letra}</Text>
              </View>
            ))}
          </View>
        </Card>

        {__DEV__ && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/galeria')} style={estilos.galeria}>
            <Text style={estilos.rotulo}>GALERIA DE COMPONENTES</Text>
          </Pressable>
        )}
      </ScrollView>
      <DegradeNoTopo altura={ALTURA_DO_DEGRADE_NO_TOPO} topo={insets.top} />
      <DegradeDaNavegacao />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: espaco.tela, paddingTop: 0, paddingBottom: 16, gap: espaco.entreCards },
  // 8 dp sob a linha do título: o gap do conteúdo (12) é maior, então a diferença sai com margem negativa.
  cabecalho: { marginBottom: espaco.baixoDoCabecalho - espaco.entreCards },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  grade: { flexDirection: 'row', gap: 10 },
  indicador: { flex: 1, height: 112, justifyContent: 'space-between' },
  valor: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  unidade: { fontFamily: fontes.texto, fontSize: 12, color: cores.textoSecundario },
  mais: { alignSelf: 'flex-end', width: 28, height: 28, borderRadius: 14, backgroundColor: cores.textoSobreCreme, alignItems: 'center', justifyContent: 'center' },
  novaTarefa: { fontFamily: fontes.textoNegrito, fontSize: 16, lineHeight: 19, color: cores.textoSobreCreme },
  semana: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  totalDaSemana: { justifyContent: 'space-between' },
  total: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  coluna: { alignItems: 'center', gap: 4 },
  barra: { width: 16, borderRadius: 3, backgroundColor: cores.trilho },
  barraComFoco: { backgroundColor: cores.textoClaro },
  letra: { fontFamily: fontes.texto, fontSize: 9, color: cores.textoSecundario },
  galeria: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
});
