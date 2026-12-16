import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { Keyboard, StyleSheet, Text, TextInput, View, type ScrollView } from 'react-native';

import { AvisoDaTarefa } from '../../frontend/componentes/AvisoDaTarefa';
import { BotaoPrincipal } from '../../frontend/componentes/BotaoPrincipal';
import { Card } from '../../frontend/componentes/Card';
import { CardDeCampo } from '../../frontend/componentes/CardDeCampo';
import { CardDeLinha } from '../../frontend/componentes/CardDeLinha';
import { EditarTarefa } from '../../frontend/componentes/EditarTarefa';
import { FolhaDeConfirmacao } from '../../frontend/componentes/FolhaDeConfirmacao';
import { RevisaoDaLinha } from '../../frontend/componentes/RevisaoDaLinha';
import { TelaDeTarefa } from '../../frontend/componentes/TelaDeTarefa';
import { useBanco } from '../../frontend/contexto/BancoContexto';
import { criarTarefasRepositorio } from '../../backend/dados/tarefasRepositorio';
import {
  avisoVisivel, comEstimativa, mensagemSemTitulo, montarRascunhos, podeSalvar, rotuloDoSalvar, SEM_ESCOLHAS, type Escolhas,
} from '../../backend/regras/novaTarefa';
import { interpretar, type TarefaInterpretada } from '../../backend/regras/parser';
import { descricaoDoPrazo } from '../../backend/regras/tarefas';
import { escreverNoTexto, type Mudanca } from '../../backend/regras/textoDaTarefa';
import { cores } from '../../frontend/tema/cores';
import { fontes } from '../../frontend/tema/tipografia';
import { hojeDe } from '../../backend/utils/datas';
import { useAjustes, useDestaque } from '../../frontend/contexto/AjustesContexto';
import { minutosPorPomodoro } from '../../backend/regras/ajustes';

export default function NovaTarefa() {
  const { id, texto } = useLocalSearchParams<{ id?: string; texto?: string }>();
  if (id) return <EditarTarefa id={Number(id)} />;
  return <Criar textoInicial={texto} />;
}

function Criar({ textoInicial = '' }: { textoInicial?: string }) {
  const destaque = useDestaque();
  const { ajustes } = useAjustes();
  const opcoes = { minutosPorPomodoro: minutosPorPomodoro(ajustes) };
  const banco = useBanco();
  const repo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const [texto, setTexto] = useState(textoInicial);
  const [escolhas, setEscolhas] = useState<Escolhas>(SEM_ESCOLHAS);
  const [falhou, setFalhou] = useState(false);
  const [naoEscreveu, setNaoEscreveu] = useState(false);
  const [aberta, setAberta] = useState<number | null>(null); // linha expandida na revisão
  const [liberada, setLiberada] = useState(false); // salvou ou escolheu descartar: sair não pergunta mais
  const [descartar, setDescartar] = useState<(() => void) | null>(null); // continua a saída que a folha interrompeu

  // Fechar com texto escrito pergunta antes: o X, o voltar do Android e o gesto de voltar passam por aqui.
  const liberarSaida = usePreventRemove(texto.trim() !== '' && !liberada, ({ repeat }) => setDescartar(() => repeat));
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const salvando = useRef(false); // toque duplo não pode gravar duas vezes
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const rolarAte = useRef<number | null>(null); // linha recém-aberta, ainda por mostrar

  const agora = new Date();
  const hoje = hojeDe(agora);
  const { tarefas } = interpretar(texto, agora, opcoes);
  const rascunhos = montarRascunhos(tarefas, escolhas);
  const semTitulo = mensagemSemTitulo(rascunhos);

  // Editar um card reescreve a linha dele no texto; o parser relê. Devolve o texto novo.
  const escrever = (lida: TarefaInterpretada, mudanca: Mudanca) => {
    const novo = escreverNoTexto(texto, lida, mudanca, agora);
    setNaoEscreveu(novo === null);
    if (novo !== null) setTexto(novo);
    return novo;
  };

  const corrigir = (lida: TarefaInterpretada) => {
    const fim = lida.inicioNoTexto + lida.linha.length;
    campo.current?.focus();
    campo.current?.setSelection(fim, fim); // cursor no fim da linha com o problema
  };

  const avisoDe = (lida: TarefaInterpretada) => {
    const aviso = avisoVisivel(lida, escolhas);
    if (!aviso) return null;
    return (
      <AvisoDaTarefa
        mensagem={aviso.mensagem}
        rotuloDaSugestao={aviso.sugestao && `USAR ${dataPorExtenso(aviso.sugestao.prazoData)}`}
        aoUsar={() => {
          const { prazoData, prazoHora } = aviso.sugestao!;
          const novo = escrever(lida, { data: prazoData, ...(prazoHora && { hora: prazoHora }) });
          if (novo === null) return;
          const relida = interpretar(novo, agora, opcoes).tarefas.find((t) => t.inicioNoTexto === lida.inicioNoTexto);
          if (relida) setEscolhas((e) => ({ ...e, avisosDispensados: [...e.avisosDispensados, relida.linha] }));
        }}
        aoCorrigir={() => corrigir(lida)}
      />
    );
  };

  const revisao = (lida: TarefaInterpretada, i: number) => (
    <RevisaoDaLinha
      lida={lida}
      rascunho={rascunhos[i]}
      agora={agora}
      aoMudar={(m) => escrever(lida, m)}
      aoEstimar={(n) => setEscolhas((e) => comEstimativa(e, i, n))}
    />
  );

  const dataPorExtenso = (prazoData: string | null) =>
    descricaoDoPrazo({ prazoData, prazoHora: null, recorrencia: null }, hoje).texto;

  const salvar = async () => {
    if (salvando.current) return;
    salvando.current = true;
    try {
      await repo.criarVarias(rascunhos, new Date().toISOString());
    } catch (erro) {
      console.error(erro);
      salvando.current = false;
      setFalhou(true);
      return;
    }
    const mensagem = rascunhos.length === 1 ? 'Tarefa criada' : `${rascunhos.length} tarefas criadas`;
    setLiberada(true);
    liberarSaida();
    router.dismissTo({ pathname: '/tarefas', params: { aviso: mensagem } });
  };

  return (
    <TelaDeTarefa
      titulo="NOVA TAREFA"
      refDaRolagem={rolagem}
      rodape={
        <>
          {naoEscreveu && <Text style={estilos.erro} accessibilityRole="alert">Não deu para mudar o texto sozinho; ajuste direto no campo.</Text>}
          {falhou && <Text style={estilos.erro} accessibilityRole="alert">Não deu para salvar. O texto continua aqui; tente de novo.</Text>}
          {semTitulo !== null && <Text style={estilos.erro}>{semTitulo}</Text>}
          <BotaoPrincipal rotulo={rotuloDoSalvar(tarefas, rascunhos)} desabilitado={!podeSalvar(rascunhos)} aoPressionar={salvar} />
        </>
      }
    >
      <Card estilo={[estilos.cardDoCampo, { borderColor: destaque }]}>
        <Text style={estilos.rotulo}>O QUE VOCÊ PRECISA FAZER?</Text>
        <TextInput
          ref={campo}
          accessibilityLabel="O que você precisa fazer?"
          autoFocus
          multiline
          value={texto}
          onChangeText={(t) => {
            setTexto(t);
            if (!t.trim()) setEscolhas(SEM_ESCOLHAS); // outra tarefa: nada do que foi editado vale
            // Linha a mais ou a menos muda a posição das outras: fecha a que estava aberta.
            if (interpretar(t, agora).tarefas.length !== tarefas.length) setAberta(null);
            setFalhou(false);
            setNaoEscreveu(false);
          }}
          placeholder="revisar slides quinta às 15h"
          placeholderTextColor={cores.textoSecundario}
          style={estilos.campo}
        />
        <View style={estilos.pilulas}>
          {tarefas.flatMap((t) =>
            t.marcas.map((m) => (
              <Text key={`${t.inicioNoTexto}-${m.inicio}`} style={[estilos.pilula, { backgroundColor: destaque }]}>
                {t.linha.slice(m.inicio, m.fim)}
              </Text>
            )),
          )}
        </View>
      </Card>

      {tarefas.length === 1 && (
        <>
          {avisoDe(tarefas[0])}
          <Text style={estilos.rotulo}>ENTENDI ASSIM</Text>
          <CardDeCampo rotulo="TÍTULO" largo vazio={!rascunhos[0].titulo}>
            <Text style={estilos.valor}>{rascunhos[0].titulo || '—'}</Text>
          </CardDeCampo>
          {revisao(tarefas[0], 0)}
        </>
      )}

      {tarefas.length > 1 && (
        <>
          <Text style={estilos.rotulo}>{tarefas.length} TAREFAS · UMA POR LINHA</Text>
          {tarefas.map((lida, i) => (
            <View
              key={i}
              style={estilos.linha}
              // Ao abrir, a linha cresce: sobe até o topo para os campos ficarem à vista.
              onLayout={(e) => {
                if (rolarAte.current !== i) return;
                rolarAte.current = null;
                const y = Math.max(0, e.nativeEvent.layout.y - 8);
                requestAnimationFrame(() => rolagem.current?.scrollTo({ y, animated: true }));
              }}
            >
              <CardDeLinha rascunho={rascunhos[i]} hoje={hoje} aberto={aberta === i} aoAlternar={() => {
                Keyboard.dismiss();
                rolarAte.current = aberta === i ? null : i;
                setAberta(aberta === i ? null : i);
              }} />
              {/* O aviso aparece mesmo com o card fechado: escondido, seria correção silenciosa. */}
              {avisoDe(lida)}
              {aberta === i && revisao(lida, i)}
            </View>
          ))}
        </>
      )}
      <FolhaDeConfirmacao
        visivel={descartar !== null}
        rotulo="DESCARTAR"
        titulo="Descartar o que você escreveu? A tarefa não será criada."
        textoDoConfirmar="DESCARTAR"
        aoCancelar={() => setDescartar(null)}
        aoConfirmar={() => {
          const sair = descartar;
          setDescartar(null);
          setLiberada(true);
          sair?.();
        }}
      />
    </TelaDeTarefa>
  );
}

const estilos = StyleSheet.create({
  cardDoCampo: { gap: 8 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  campo: { minHeight: 112, padding: 0, paddingBottom: 32, textAlignVertical: 'top', fontFamily: fontes.texto, fontSize: 18, lineHeight: 27, color: cores.creme },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, minHeight: 26 },
  pilula: {
    overflow: 'hidden', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 5,
    fontFamily: fontes.textoNegrito, fontSize: 10, color: cores.creme,
  },
  linha: { gap: 10 },
  valor: { fontFamily: fontes.texto, fontSize: 16, color: cores.creme },
  erro: { fontFamily: fontes.texto, fontSize: 12, color: cores.creme },
});
