import { useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvisoComDesfazer } from '../../../frontend/componentes/AvisoComDesfazer';
import { BotaoFlutuante } from '../../../frontend/componentes/BotaoFlutuante';
import { useReservaDaNavegacao } from '../../../frontend/componentes/Navegacao';
import { Card } from '../../../frontend/componentes/Card';
import { CabecalhoDeTela } from '../../../frontend/componentes/CabecalhoDeTela';
import { Chip } from '../../../frontend/componentes/Chip';
import { DegradeDaNavegacao, DegradeNoTopo } from '../../../frontend/componentes/Degrades';
import { FolhaDeConfirmacao } from '../../../frontend/componentes/FolhaDeConfirmacao';
import { LinhaDeTarefa } from '../../../frontend/componentes/LinhaDeTarefa';
import { SecaoDeConcluidas } from '../../../frontend/componentes/SecaoDeConcluidas';
import type { Tarefa } from '../../../backend/dados/tarefasRepositorio';
import { useListaDeTarefas } from '../../../frontend/hooks/useListaDeTarefas';
import { useTravarArrastoDasAbas } from '../../../frontend/hooks/useTravarArrastoDasAbas';
import { venceu } from '../../../backend/regras/pomodoro';
import { agruparTarefas, atrasada, contagemDeHoje, FILTROS, mensagemVazia, secoesDoFiltro, type Filtro } from '../../../backend/regras/tarefas';
import { cores } from '../../../frontend/tema/cores';
import { espaco } from '../../../frontend/tema/espaco';
import { fontes } from '../../../frontend/tema/tipografia';
import { hojeDe } from '../../../backend/utils/datas';
import { useAjustes } from '../../../frontend/contexto/AjustesContexto';

const TEMPO_DO_AVISO_MS = 5000;
const ALTURA_DO_DEGRADE_DA_LISTA = 12; // igual ao espaço acima do primeiro rótulo: em repouso não esmaece nada

interface Aviso {
  mensagem: string;
  desfazer?: { acao: 'concluir' | 'excluir'; id: number };
}

export default function Tarefas() {
  const { ajustes } = useAjustes();
  const insets = useSafeAreaInsets();
  const reserva = useReservaDaNavegacao();
  const { dados, concluir, desfazerConclusao, reabrir, restaurar } = useListaDeTarefas();
  const { aoTocarNaFaixa, aoArrastarNaFaixa } = useTravarArrastoDasAbas();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [concluidasAbertas, setConcluidasAbertas] = useState(false);
  const [confirmar, setConfirmar] = useState<Tarefa | null>(null);
  // Um aviso por vez, no pé da tela. `desfazer` é o que o DESFAZER reverte, quando há o que reverter.
  const [avisoNaTela, setAvisoNaTela] = useState<Aviso | null>(null);

  // Some sozinho depois de 5 s; um aviso novo reinicia a contagem.
  useEffect(() => {
    if (avisoNaTela === null) return;
    const id = setTimeout(() => setAvisoNaTela(null), TEMPO_DO_AVISO_MS);
    return () => clearTimeout(id);
  }, [avisoNaTela]);

  // Aviso vindo de outra tela (ex.: "Tarefa criada"). Sai logo da rota DESTA tela (router.setParams
  // mexe na que estiver em foco), e assim uma mensagem igual aparece de novo.
  type Vindos = { aviso?: string; excluida?: string; concluida?: string };
  const { aviso, excluida, concluida } = useLocalSearchParams<Vindos>();
  const navegacao = useNavigation<{ setParams: (p: Vindos) => void }>();
  // Ajuste durante a renderização (e não num efeito), como o React recomenda para copiar uma prop.
  const [avisoVisto, setAvisoVisto] = useState<string>();
  if (aviso !== avisoVisto) {
    setAvisoVisto(aviso);
    if (aviso) {
      const desfazer: Aviso['desfazer'] = excluida
        ? { acao: 'excluir', id: Number(excluida) }
        : concluida
          ? { acao: 'concluir', id: Number(concluida) }
          : undefined;
      setAvisoNaTela({ mensagem: aviso, desfazer });
    }
  }
  useEffect(() => {
    if (aviso) navegacao.setParams({ aviso: undefined, excluida: undefined, concluida: undefined });
  }, [aviso, navegacao]);

  const grupos = useMemo(() => (dados ? agruparTarefas(dados.tarefas, dados.agora) : null), [dados]);

  const hojeFeito = dados ? contagemDeHoje(dados.tarefas, dados.agora) : null;
  const cabecalho = (
    <View style={[estilos.cabecalho, { paddingTop: insets.top }]}>
      <CabecalhoDeTela
        titulo="TAREFAS"
        direita={hojeFeito ? <Text style={estilos.rotuloDaSecao}>{hojeFeito.feitas} / {hojeFeito.total} FEITAS HOJE</Text> : undefined}
      />
    </View>
  );

  if (!dados || !grupos) return <View style={estilos.tela}>{cabecalho}</View>;

  const hoje = hojeDe(dados.agora);
  const secoes = secoesDoFiltro(grupos, filtro);
  const semPendentes = grupos.hoje.length + grupos.proximos.length + grupos.semPrazo.length === 0;
  const algumaSecao = secoes.some((s) => s.tarefas.length > 0);

  const linha = (t: Tarefa) => (
    <LinhaDeTarefa
      key={t.id}
      tarefa={t}
      feitas={dados.sessoesPorTarefa.get(t.id) ?? 0}
      hoje={hoje}
      estaAtrasada={atrasada(t, dados.agora)}
      aoConcluir={async () => {
        await concluir(t);
        setAvisoNaTela({ mensagem: 'Tarefa concluída', desfazer: { acao: 'concluir', id: t.id } });
      }}
      aoAbrir={() => router.push({ pathname: '/nova-tarefa', params: { id: String(t.id) } })}
      emFoco={dados.ativa?.tarefaId === t.id}
      aoIniciarFoco={() => {
        const { ativa } = dados;
        if (!ativa || venceu(ativa, new Date())) setConfirmar(t);
        else if (ativa.tarefaId === t.id) router.push('/foco');
        else setAvisoNaTela({ mensagem: 'Já existe um pomodoro ativo.' });
      }}
    />
  );

  return (
    <View style={estilos.tela}>
      {cabecalho}

      {/* Faixa protegida: enquanto o dedo está aqui, as abas não trocam por arrasto. */}
      <View style={estilos.faixaDosFiltros} {...aoTocarNaFaixa}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.conteudoDosFiltros} {...aoArrastarNaFaixa}>
          {FILTROS.map((f) => (
            <Chip key={f.chave} rotulo={f.rotulo} selecionado={filtro === f.chave} aoPressionar={() => setFiltro(f.chave)} />
          ))}
        </ScrollView>
      </View>

      <View style={estilos.rolagem}>
      <ScrollView style={estilos.rolagem} contentContainerStyle={[estilos.lista, { paddingBottom: 90 + reserva }]}>
        {secoes.map((s) =>
          s.tarefas.length === 0 ? null : s.chave === 'concluidas' ? (
            <SecaoDeConcluidas key={s.chave} tarefas={s.tarefas} agora={dados.agora} aberta semCabecalho aoAlternar={() => {}} aoReabrir={reabrir} />
          ) : (
            <View key={s.chave} style={estilos.secao}>
              <Text style={estilos.rotuloDaSecao}>{s.titulo}</Text>
              {s.tarefas.map(linha)}
            </View>
          ),
        )}

        {!algumaSecao && filtro === 'todas' && semPendentes && (
          <Card estilo={estilos.vazio}>
            <Text style={estilos.rotuloDaSecao}>NENHUMA TAREFA PENDENTE</Text>
            <Text style={estilos.textoVazio}>Toque no + e escreva do seu jeito. Uma linha por tarefa cria várias de uma vez.</Text>
          </Card>
        )}
        {!algumaSecao && filtro !== 'todas' && <Text style={estilos.mensagemVazia}>{mensagemVazia(filtro)}</Text>}

        {filtro === 'todas' && (
          <SecaoDeConcluidas
            tarefas={grupos.concluidas}
            agora={dados.agora}
            aberta={concluidasAbertas}
            aoAlternar={() => setConcluidasAbertas((v) => !v)}
            aoReabrir={reabrir}
          />
        )}
      </ScrollView>
      <DegradeNoTopo altura={ALTURA_DO_DEGRADE_DA_LISTA} />
      </View>

      <DegradeDaNavegacao />
      <BotaoFlutuante rotulo="Nova tarefa" aoPressionar={() => router.push('/nova-tarefa')} />

      {avisoNaTela && (
        <AvisoComDesfazer
          mensagem={avisoNaTela.mensagem}
          aoDesfazer={
            avisoNaTela.desfazer &&
            (async () => {
              const { acao, id } = avisoNaTela.desfazer!;
              setAvisoNaTela(null);
              await (acao === 'concluir' ? desfazerConclusao(id) : restaurar(id));
            })
          }
        />
      )}

      <FolhaDeConfirmacao
        visivel={confirmar !== null}
        rotulo={`INICIAR FOCO · ${ajustes.focoMin} MIN`}
        titulo={confirmar?.titulo ?? ''}
        textoDoConfirmar="INICIAR"
        aoCancelar={() => setConfirmar(null)}
        aoConfirmar={() => {
          const id = confirmar?.id;
          setConfirmar(null);
          if (id !== undefined) router.push({ pathname: '/foco', params: { tarefaId: String(id) } });
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espaco.tela }, // os chips já têm ~10 dp de folga acima deles
  faixaDosFiltros: { flexGrow: 0, paddingVertical: 6 }, // zona protegida um pouco maior que os chips
  conteudoDosFiltros: { paddingHorizontal: 16, paddingVertical: 4, gap: 6 },
  rolagem: { flex: 1 },
  lista: { paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  secao: { gap: 8 },
  rotuloDaSecao: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  vazio: { gap: 12, paddingVertical: 20 },
  textoVazio: { fontFamily: fontes.texto, fontSize: 14, lineHeight: 20, color: cores.creme },
  mensagemVazia: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSecundario, paddingHorizontal: 4, paddingTop: 8 },
});
