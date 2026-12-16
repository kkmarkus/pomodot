import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotaoPrincipal } from '../../frontend/componentes/BotaoPrincipal';
import { Card } from '../../frontend/componentes/Card';
import { FolhaDeConfirmacao } from '../../frontend/componentes/FolhaDeConfirmacao';
import { NumeroPixel } from '../../frontend/componentes/NumeroPixel';
import { useBanco } from '../../frontend/contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type Tarefa } from '../../backend/dados/tarefasRepositorio';
import { fimDoDia, formatarTempo, inicioDoDia } from '../../backend/regras/pomodoro';
import { montarResumo, tempoNaTarefa, textoDoQueFalta } from '../../backend/regras/resumo';
import { proximaAoConcluir } from '../../backend/regras/tarefas';
import { cores } from '../../frontend/tema/cores';
import { espaco } from '../../frontend/tema/espaco';
import { fontes } from '../../frontend/tema/tipografia';
import { hojeDe } from '../../backend/utils/datas';
import { useAjustes, useDestaque } from '../../frontend/contexto/AjustesContexto';
import { pomodorosDaMeta } from '../../backend/regras/ajustes';

type Dados = ReturnType<typeof montarResumo> & { tarefa: Tarefa };

export default function Resumo() {
  const { ajustes } = useAjustes();
  const destaque = useDestaque();
  const insets = useSafeAreaInsets();
  const { sessaoId } = useLocalSearchParams<{ sessaoId?: string }>();
  const id = Number(sessaoId);
  const banco = useBanco();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [descartando, setDescartando] = useState(false);
  const ocupado = useRef(false); // toque duplo não pode gravar duas vezes

  useEffect(() => {
    let vivo = true;
    (async () => {
      const sessao = await sessoesRepo.buscar(id);
      const tarefa = sessao && (await tarefasRepo.buscarPorId(sessao.tarefaId));
      if (!sessao || !tarefa) throw new Error(`Sessão ${sessaoId} não encontrada`);
      const daTarefa = await sessoesRepo.listarPorTarefa(tarefa.id);
      const doDia = await sessoesRepo.listarEntre(inicioDoDia(new Date()), fimDoDia(new Date()));
      if (vivo) setDados({ tarefa, ...montarResumo(sessao, daTarefa, doDia) });
    })().catch((e) => {
      console.error(e);
      if (vivo) setErro('Não deu para abrir o resumo.');
    });
    return () => {
      vivo = false;
    };
  }, [id, sessaoId, sessoesRepo, tarefasRepo]);

  const irParaALista = (params: Record<string, string> = {}) => router.dismissTo({ pathname: '/tarefas', params });

  const fazer = async (acao: () => Promise<void>, falha: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      await acao();
    } catch (e) {
      console.error(e);
      ocupado.current = false;
      setErro(falha);
    }
  };

  const concluir = (tarefa: Tarefa) =>
    fazer(async () => {
      const agora = new Date();
      const proxima = proximaAoConcluir(tarefa, hojeDe(agora));
      await tarefasRepo.concluir(tarefa.id, agora.toISOString(), proxima ?? undefined);
      irParaALista({ aviso: 'Tarefa concluída', concluida: String(tarefa.id) });
    }, 'Não deu para concluir; tente de novo.');

  const descartar = () => {
    setDescartando(false);
    void fazer(async () => {
      await sessoesRepo.descartar(id);
      irParaALista({ aviso: 'Sessão descartada' });
    }, 'Não deu para descartar; tente de novo.');
  };

  const moldura = [estilos.tela, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + espaco.rodape }];

  if (!dados) {
    return (
      <View style={moldura}>
        {erro && <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text>}
        {erro && <BotaoPrincipal rotulo="VOLTAR" variante="secundario" aoPressionar={() => irParaALista()} />}
      </View>
    );
  }

  const { tarefa, completa, focadoSeg, planejadoSeg, feitas, totalSeg, pomodorosHoje } = dados;
  const naTarefa = tempoNaTarefa(totalSeg);
  const metaDePomodoros = pomodorosDaMeta(ajustes);
  const concluida = tarefa.concluidaEm !== null || tarefa.excluidaEm !== null;

  return (
    <View style={moldura}>
      <ScrollView style={estilos.rolagem} contentContainerStyle={estilos.conteudo}>
        <View style={estilos.cabecalho}>
          <Text style={estilos.rotulo}>SESSÃO ENCERRADA{completa ? ' · COMPLETA' : ''}</Text>
          <Text style={estilos.titulo}>{tarefa.titulo}</Text>
        </View>

        <Card variante="destaque" estilo={estilos.tempo}>
          <Text style={estilos.rotuloNoDestaque}>TEMPO FOCADO</Text>
          <View style={estilos.valor}>
            <NumeroPixel valor={formatarTempo(focadoSeg)} tamanho={52} cor={cores.creme} />
            <Text style={estilos.rotuloNoDestaque}>/ {formatarTempo(planejadoSeg)}</Text>
          </View>
        </Card>

        <View style={estilos.grade}>
          <Card estilo={estilos.indicador}>
            <Text style={estilos.rotulo}>SESSÕES</Text>
            <View style={estilos.valor}>
              <NumeroPixel valor={String(feitas)} tamanho={40} cor={cores.creme} />
              <Text style={estilos.rotulo}>DE {tarefa.estimativa}</Text>
            </View>
            <Text style={estilos.nota}>{textoDoQueFalta(feitas, tarefa.estimativa)}</Text>
          </Card>
          <Card estilo={estilos.indicador}>
            <Text style={estilos.rotulo}>NESTA TAREFA</Text>
            <View style={estilos.valor}>
              <NumeroPixel valor={naTarefa.valor} tamanho={40} cor={cores.creme} />
              <Text style={estilos.rotulo}>{naTarefa.unidade}</Text>
            </View>
          </Card>
        </View>

        <Card estilo={estilos.hoje}>
          <View style={estilos.linhaDeHoje}>
            <Text style={estilos.rotulo}>POMODOROS HOJE</Text>
            <Text style={estilos.rotulo}>{pomodorosHoje} / {metaDePomodoros}</Text>
          </View>
          <View style={estilos.barras}>
            {Array.from({ length: metaDePomodoros }, (_, i) => (
              <View key={i} style={[estilos.barra, i < pomodorosHoje && estilos.barraFeita, i === pomodorosHoje - 1 && { backgroundColor: destaque }]} />
            ))}
          </View>
        </Card>

        <Pressable accessibilityRole="button" onPress={() => setDescartando(true)} style={estilos.descartar}>
          <Text style={estilos.textoDoDescartar}>Descartar esta sessão</Text>
        </Pressable>
      </ScrollView>

      {erro && <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text>}
      {!concluida && <Text style={estilos.aviso}>O tempo fica salvo nesta tarefa até você concluí-la.</Text>}
      {!concluida && (
        <BotaoPrincipal rotulo="NOVO POMODORO" aoPressionar={() => router.replace({ pathname: '/foco', params: { tarefaId: String(tarefa.id) } })} />
      )}
      <View style={estilos.botoes}>
        <View style={estilos.botao}>
          <BotaoPrincipal rotulo="CONTINUAR DEPOIS" variante="secundario" aoPressionar={() => irParaALista()} />
        </View>
        {!concluida && (
          <View style={estilos.botao}>
            <BotaoPrincipal rotulo="CONCLUIR TAREFA" variante="destaque" aoPressionar={() => concluir(tarefa)} />
          </View>
        )}
      </View>

      <FolhaDeConfirmacao
        visivel={descartando}
        rotulo="DESCARTAR SESSÃO · NÃO DÁ PARA RECUPERAR"
        titulo={tarefa.titulo}
        textoDoConfirmar="DESCARTAR"
        aoCancelar={() => setDescartando(false)}
        aoConfirmar={descartar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, paddingHorizontal: espaco.tela, gap: espaco.entreCards },
  rolagem: { flex: 1 },
  conteudo: { gap: espaco.entreCards },
  cabecalho: { gap: 4, marginBottom: 2 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  titulo: { fontFamily: fontes.texto, fontSize: 20, lineHeight: 27, color: cores.creme },
  tempo: { gap: 10 },
  rotuloNoDestaque: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.creme },
  grade: { flexDirection: 'row', gap: espaco.entreColunas },
  indicador: { flex: 1, gap: 8 },
  valor: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  nota: { fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
  hoje: { gap: 14 },
  linhaDeHoje: { flexDirection: 'row', justifyContent: 'space-between' },
  barras: { flexDirection: 'row', gap: 8 },
  barra: { flex: 1, height: 10, borderRadius: 5, backgroundColor: cores.trilho },
  barraFeita: { backgroundColor: cores.textoClaro },
  descartar: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  textoDoDescartar: { fontFamily: fontes.texto, fontSize: 12, textDecorationLine: 'underline', color: cores.textoSecundario },
  aviso: { fontFamily: fontes.texto, fontSize: 11, textAlign: 'center', color: cores.textoSecundario },
  botoes: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1 },
  erro: { fontFamily: fontes.texto, fontSize: 12, textAlign: 'center', color: cores.creme },
});
