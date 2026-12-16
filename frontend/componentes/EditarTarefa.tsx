// Editar uma tarefa: cada campo se muda por toque (o texto não é relido pelo parser).
import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio, type Sessao } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type DadosTarefa } from '../../backend/dados/tarefasRepositorio';
import { sessoesDoHistorico, textoDaSessao } from '../../backend/regras/historico';
import { aplicarMudanca, paraEdicao } from '../../backend/regras/novaTarefa';
import { cores } from '../tema/cores';
import { espaco } from '../tema/espaco';
import { fontes } from '../tema/tipografia';
import { hojeDe, horaDe, paraIso } from '../../backend/utils/datas';
import { BotaoPrincipal } from './BotaoPrincipal';
import { CamposDaTarefa } from './CamposDaTarefa';
import { Card } from './Card';
import { FolhaDeConfirmacao } from './FolhaDeConfirmacao';
import { SeletorDeEstimativa } from './SeletorDeEstimativa';
import { TelaDeTarefa } from './TelaDeTarefa';

export function EditarTarefa({ id }: { id: number }) {
  const banco = useBanco();
  const repo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [rascunho, setRascunho] = useState<Required<DadosTarefa> | null>(null);
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [descartando, setDescartando] = useState<Sessao | null>(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ocupado = useRef(false); // toque duplo não pode gravar nem excluir duas vezes

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const tarefa = await repo.buscarPorId(id);
      if (!vivo) return;
      if (!tarefa || tarefa.excluidaEm || tarefa.concluidaEm) return router.back();
      const lista = await sessoesRepo.listarPorTarefa(id);
      if (!vivo) return;
      setRascunho(paraEdicao(tarefa));
      setSessoes(lista);
    })();
    return () => {
      vivo = false;
    };
  }, [id, repo, sessoesRepo]);

  const agora = new Date();
  const hoje = hojeDe(agora);
  const titulo = rascunho?.titulo.trim() ?? '';
  const horaPassou = rascunho?.prazoData === paraIso(hoje) && !!rascunho.prazoHora && rascunho.prazoHora < horaDe(agora);
  const historico = sessoesDoHistorico(sessoes);

  // Grava e volta para a lista com o aviso; se falhar, a tela fica como está.
  const concluirCom = async (acao: () => Promise<void>, params: Record<string, string>, falha: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      await acao();
    } catch (e) {
      console.error(e);
      ocupado.current = false;
      setErro(falha);
      return;
    }
    router.dismissTo({ pathname: '/tarefas', params });
  };

  const salvar = () =>
    concluirCom(() => repo.atualizar(id, { ...rascunho!, titulo }), { aviso: 'Tarefa salva' }, 'Não deu para salvar; tente de novo.');

  // Pede confirmação aqui e ainda oferece DESFAZER na lista.
  const pedirExclusao = () => {
    Keyboard.dismiss();
    setConfirmandoExclusao(true);
  };

  const excluir = () => {
    setConfirmandoExclusao(false);
    return concluirCom(
      () => repo.excluir(id, new Date().toISOString()),
      { aviso: 'Tarefa excluída', excluida: String(id) },
      'Não deu para excluir; tente de novo.',
    );
  };

  const descartar = async () => {
    const sessao = descartando!;
    setDescartando(null);
    try {
      await sessoesRepo.descartar(sessao.id);
      setSessoes(await sessoesRepo.listarPorTarefa(id));
    } catch (e) {
      console.error(e);
      setErro('Não deu para descartar; tente de novo.');
    }
  };

  return (
    <TelaDeTarefa
      titulo="EDITAR TAREFA"
      rodape={
        <>
          {erro && <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text>}
          <View style={estilos.botoes}>
            <View style={estilos.botao}>
              <BotaoPrincipal rotulo="EXCLUIR" variante="secundario" desabilitado={!rascunho} aoPressionar={pedirExclusao} />
            </View>
            <View style={estilos.botao}>
              <BotaoPrincipal rotulo="SALVAR" desabilitado={!rascunho || !titulo} aoPressionar={salvar} />
            </View>
          </View>
        </>
      }
    >
      {rascunho && (
        <>
          <Card estilo={estilos.cardDoTitulo}>
            <Text style={estilos.rotulo}>TÍTULO</Text>
            <TextInput
              accessibilityLabel="Título"
              value={rascunho.titulo}
              onChangeText={(t) => setRascunho((r) => r && { ...r, titulo: t })}
              style={estilos.campo}
            />
          </Card>
          <View style={estilos.grade}>
            <CamposDaTarefa
              prazoData={rascunho.prazoData}
              prazoHora={rascunho.prazoHora}
              recorrencia={rascunho.recorrencia}
              agora={agora}
              mostrarChips={!rascunho.prazoData}
              notaDaHora={horaPassou ? 'Essa hora já passou hoje.' : undefined}
              aoMudar={(m) => setRascunho((r) => r && aplicarMudanca(r, m, agora))}
            />
            <SeletorDeEstimativa
              valor={rascunho.estimativa}
              aoMudar={(estimativa) => setRascunho((r) => r && { ...r, estimativa })}
            />
          </View>

          <Text style={estilos.rotulo}>HISTÓRICO DE SESSÕES</Text>
          {historico.length === 0 && <Text style={estilos.vazio}>Nenhuma sessão ainda.</Text>}
          {historico.map((s) => {
            const { quando, detalhe } = textoDaSessao(s, hoje);
            return (
              <Card key={s.id} estilo={estilos.sessao}>
                <View style={estilos.textosDaSessao}>
                  <Text style={estilos.quando}>{quando}</Text>
                  <Text style={estilos.rotulo}>{detalhe}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Descartar a sessão de ${quando}`}
                  onPress={() => setDescartando(s)}
                  style={estilos.botaoPequeno}
                >
                  <Text style={estilos.textoDoBotao}>DESCARTAR</Text>
                </Pressable>
              </Card>
            );
          })}
        </>
      )}

      <FolhaDeConfirmacao
        visivel={descartando !== null}
        rotulo="DESCARTAR SESSÃO · NÃO DÁ PARA RECUPERAR"
        titulo={descartando ? textoDaSessao(descartando, hoje).quando : ''}
        textoDoConfirmar="DESCARTAR"
        aoCancelar={() => setDescartando(null)}
        aoConfirmar={descartar}
      />
      <FolhaDeConfirmacao
        visivel={confirmandoExclusao}
        rotulo="EXCLUIR TAREFA"
        titulo={titulo || 'Sem título'}
        textoDoConfirmar="EXCLUIR"
        aoCancelar={() => setConfirmandoExclusao(false)}
        aoConfirmar={excluir}
      />
    </TelaDeTarefa>
  );
}

const estilos = StyleSheet.create({
  cardDoTitulo: { gap: 8 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  campo: { minHeight: 44, padding: 0, fontFamily: fontes.texto, fontSize: 18, color: cores.creme },
  grade: { flexDirection: 'row', flexWrap: 'wrap', rowGap: espaco.entreCards, columnGap: espaco.entreColunas },
  vazio: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSecundario },
  sessao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  textosDaSessao: { flexShrink: 1, gap: 4 },
  quando: { fontFamily: fontes.texto, fontSize: 14, color: cores.creme },
  botaoPequeno: { height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, paddingHorizontal: 14, justifyContent: 'center' },
  textoDoBotao: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.creme },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botao: { flex: 1 },
  erro: { fontFamily: fontes.texto, fontSize: 12, color: cores.creme },
});
