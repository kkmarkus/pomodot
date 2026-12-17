import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Balao, type AlvoDoBalao } from '../../frontend/componentes/Balao';
import { BotaoPrincipal } from '../../frontend/componentes/BotaoPrincipal';
import { DialDePontos } from '../../frontend/componentes/DialDePontos';
import { EscolhaDaTarefa } from '../../frontend/componentes/EscolhaDaTarefa';
import { IconePixel } from '../../frontend/componentes/IconePixel';
import { NumeroPixel } from '../../frontend/componentes/NumeroPixel';
import { TelaDeStandby } from '../../frontend/componentes/TelaDeStandby';
import { useDica } from '../../frontend/hooks/useDica';
import { useSessaoDeFoco } from '../../frontend/hooks/useSessaoDeFoco';
import { duracaoDaFase, formatarTempo, NOME_DA_FASE, posicaoNoCiclo, proximaPausa, restanteSeg } from '../../backend/regras/pomodoro';
import { podeEntrarEmStandby } from '../../backend/regras/standby';
import { usePosicaoDoCelular } from '../../frontend/hooks/standby/sensor';
import { useTelaDeStandby } from '../../frontend/hooks/standby/tela';
import { cores } from '../../frontend/tema/cores';
import { fontes } from '../../frontend/tema/tipografia';
import { useAjustes } from '../../frontend/contexto/AjustesContexto';
import { espaco } from '../../frontend/tema/espaco';

// Altura do tempo (NumeroPixel de 56): 0,7 do tamanho, a caixa do desenho.
const ALTURA_DO_TEMPO = 40;
const ESPACO_DIAL_TEMPO = 24;

export default function Foco() {
  const insets = useSafeAreaInsets();
  const { ajustes } = useAjustes();
  const [areaDoDial, setAreaDoDial] = useState({ largura: 0, altura: 0 }); // o que sobra para o dial e o tempo
  const { tarefaId, standby, acao, sessaoId: sessaoDaAcao, deTarefa, n: marcaDaAcao } = useLocalSearchParams<{
    tarefaId?: string;
    standby?: string;
    acao?: string;
    sessaoId?: string;
    deTarefa?: string;
    n?: string;
  }>();
  const [pedida] = useState(() => (tarefaId ? Number(tarefaId) : null));
  const foco = useSessaoDeFoco(pedida);
  const dica = useDica('foco');

  // Botão da notificação (ver GatilhoDosAvisos): a ação é um "aperto virtual" do botão que esta tela mostra.
  // Só vale se o botão está visível agora e se a sessão ainda é a do aviso; senão, a tela só abre. Passa pela
  // fila do hook, junto com a sincronização ao voltar para o app.
  const acaoJaTratada = useRef<string | null>(null);
  useEffect(() => {
    if (!acao || !marcaDaAcao || !foco.estado || acaoJaTratada.current === marcaDaAcao) return;
    acaoJaTratada.current = marcaDaAcao;
    const { sessao } = foco.estado;
    const acabou = sessao !== null && sessao.estado !== 'ativa';
    const daNotificacao = sessao !== null && String(sessao.id) === sessaoDaAcao;
    // Com a pausa automática o foco do aviso já virou a pausa seguinte (id logo depois, mesma tarefa, e é uma PAUSA:
    // um foco novo da mesma tarefa não pode ser encerrado por uma notificação velha).
    const daMesmaCadeia =
      sessao !== null && sessao.fase !== 'foco' && String(sessao.tarefaId) === deTarefa && sessao.id - Number(sessaoDaAcao) === 1;
    if (acao === 'iniciarPausa' && sessao && acabou && sessao.fase === 'foco' && daNotificacao) {
      void foco.iniciarPausa(sessao.tarefaId);
    } else if (acao === 'iniciarFoco' && sessao && acabou && sessao.fase !== 'foco') {
      void foco.iniciarFoco(sessao.tarefaId);
    } else if (acao === 'encerrar' && sessao && (daNotificacao || daMesmaCadeia)) {
      void foco.encerrar().then((id) => {
        if (id !== undefined) router.replace(id === null ? '/tarefas' : { pathname: '/resumo', params: { sessaoId: String(id) } });
      });
    }
    router.setParams({ acao: '', sessaoId: '', deTarefa: '', n: '' }); // limpa, para o mesmo botão valer de novo depois
  }, [acao, marcaDaAcao, sessaoDaAcao, deTarefa, foco]);
  const { width: larguraDaTela } = useWindowDimensions();
  const telaDoFoco = useRef<ComponentRef<typeof View>>(null);
  const dial = useRef<ComponentRef<typeof View>>(null);
  const [alvoDaDica, setAlvoDaDica] = useState<(AlvoDoBalao & { centroDaSeta: number }) | null>(null);
  // Aponta para a borda de cima do dial (altura 0): o balão fica acima dele, dentro da tela. Com a área
  // inteira do dial como alvo ele não cabia em cima e ia para baixo, saindo da tela.
  const medirODial = () =>
    telaDoFoco.current?.measureInWindow((_x, yDaTela, _l, alturaDaTela) =>
      dial.current?.measureInWindow((x, y, largura) =>
        setAlvoDaDica({ topo: y - yDaTela, altura: 0, alturaDaTela, centroDaSeta: larguraDaTela - 16 - (x + largura / 2) }),
      ),
    );
  const moldura = [estilos.tela, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + espaco.rodape }];
  // `standby=1`: o celular já foi deitado em outra tela.
  const [emStandby, setEmStandby] = useState(standby === '1');
  const sairDoStandby = useCallback(() => setEmStandby(false), []);
  const sessaoAtual = foco.estado?.sessao ?? null;
  const emAndamento = sessaoAtual?.estado === 'ativa';
  // Durante o Standby o sensor continua mesmo com a fase acabada, para o retrato ainda tirar dele.
  usePosicaoDoCelular(ajustes.standby && (emAndamento || emStandby), emStandby ? 'paisagem' : 'retrato', (posicao) => {
    if (posicao === 'retrato') sairDoStandby();
    else if (podeEntrarEmStandby(ajustes.standby, sessaoAtual)) setEmStandby(true);
  });
  const mostrandoStandby = emStandby && sessaoAtual !== null;
  // Tela acesa com o pomodoro em andamento (pausado conta) e sempre no Standby; acabou, ela pode apagar.
  const acesa = emAndamento || mostrandoStandby;
  useEffect(() => {
    if (!acesa) return;
    void activateKeepAwakeAsync('foco');
    return () => void deactivateKeepAwake('foco');
  }, [acesa]);
  useTelaDeStandby(mostrandoStandby, sairDoStandby);
  // O voltar do Android sai do Standby antes de sair da tela.
  useEffect(() => {
    if (!mostrandoStandby) return;
    const inscricao = BackHandler.addEventListener('hardwareBackPress', () => {
      sairDoStandby();
      return true;
    });
    return () => inscricao.remove();
  }, [mostrandoStandby, sairDoStandby]);
  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/tarefas'));

  if (!foco.estado) {
    return (
      <View style={moldura}>
        {foco.falha && <Text style={estilos.erro} accessibilityRole="alert">Não deu para abrir o foco.</Text>}
        {foco.falha && <BotaoPrincipal rotulo="VOLTAR" variante="secundario" aoPressionar={voltar} />}
      </View>
    );
  }

  const { sessao, titulo, doDia, outraEmAndamento } = foco.estado;
  if (!sessao) {
    return (
      <View style={[moldura, { paddingHorizontal: espaco.tela }]}>
        <EscolhaDaTarefa aoEscolher={foco.iniciarFoco} aoCancelar={voltar} />
      </View>
    );
  }

  const acabou = sessao.estado !== 'ativa';
  const pausada = sessao.pausadoDesde !== null;
  const emFoco = sessao.fase === 'foco';
  const restante = acabou ? 0 : Math.ceil(restanteSeg(sessao, foco.agora));
  // O tempo fica junto do dial (24 dp abaixo, como na demo); o dial encolhe o que o tempo ocupa.
  const tamanho = Math.floor(Math.min(areaDoDial.largura, areaDoDial.altura - ALTURA_DO_TEMPO - ESPACO_DIAL_TEMPO, 360));
  const pausa = proximaPausa(doDia, ajustes);

  const encerrar = async () => {
    const id = await foco.encerrar();
    if (id === undefined) return; // falhou: continua na tela, com o aviso
    router.replace(id === null ? '/tarefas' : { pathname: '/resumo', params: { sessaoId: String(id) } });
  };

  const fase = `${NOME_DA_FASE[sessao.fase]} · ${posicaoNoCiclo(doDia, sessao, ajustes)}/${ajustes.ciclosAteALonga}`;
  const chamada = acabou ? (
    <View style={estilos.chamada} accessibilityRole="alert">
      <View style={estilos.textosDaChamada}>
        <Text style={estilos.tituloDaChamada}>{emFoco ? 'FOCO CONCLUÍDO' : 'PAUSA CONCLUÍDA'}</Text>
        <Text style={estilos.textoDaChamada}>
          {emFoco ? `Hora da ${NOME_DA_FASE[pausa].toLowerCase()} de ${duracaoDaFase(pausa, ajustes) / 60} min.` : 'Próximo pomodoro nesta tarefa?'}
        </Text>
      </View>
      <View style={estilos.botoesDaChamada}>
        <View style={estilos.botao}>
          <BotaoPrincipal rotulo="ENCERRAR" variante="sobreCreme" aoPressionar={encerrar} />
        </View>
        <View style={estilos.botao}>
          <BotaoPrincipal
            rotulo={emFoco ? 'INICIAR PAUSA' : 'INICIAR FOCO'}
            variante="destaque"
            aoPressionar={() => (emFoco ? foco.iniciarPausa(sessao.tarefaId) : foco.iniciarFoco(sessao.tarefaId))}
          />
        </View>
      </View>
    </View>
  ) : null;

  if (mostrandoStandby) {
    return (
      <TelaDeStandby
        titulo={titulo}
        fase={fase}
        restanteSeg={restante}
        duracaoSeg={sessao.duracaoPlanejadaSeg}
        pausada={pausada}
        chamada={chamada}
        aoAlternar={foco.alternarPausa}
        aoSair={sairDoStandby}
      />
    );
  }

  return (
    <View ref={telaDoFoco} style={moldura}>
      <View style={estilos.cabecalho}>
        <Text style={estilos.rotulo}>{pausada ? `${fase} · PAUSADO` : fase}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar; o tempo continua" onPress={voltar} style={estilos.redondo}>
          {/* A ponta é fina e o peso fica do lado aberto: um pouco à esquerda, a seta parece no meio. */}
          <View style={estilos.seta}>
            <IconePixel nome="anterior" cor={cores.creme} />
          </View>
        </Pressable>
      </View>

      <View style={estilos.tarefa}>
        <Text style={estilos.rotulo}>TAREFA ATUAL</Text>
        <Text style={estilos.titulo} numberOfLines={3}>{titulo}</Text>
        {outraEmAndamento && <Text style={estilos.erro} accessibilityRole="alert">Já existe um pomodoro ativo.</Text>}
      </View>

      <View
        style={estilos.espacoDoDial}
        onLayout={(e) => {
          setAreaDoDial({ largura: e.nativeEvent.layout.width, altura: e.nativeEvent.layout.height });
        }}
      >
        {tamanho > 0 && (
          <Pressable
            ref={dial}
            collapsable={false}
            onLayout={medirODial}
            accessibilityRole="button"
            accessibilityLabel={pausada ? 'Retomar o tempo' : 'Pausar o tempo'}
            accessibilityState={{ disabled: acabou }}
            disabled={acabou}
            onPress={foco.alternarPausa}
            style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }}
          >
            <DialDePontos tamanho={tamanho} fracao={restante / sessao.duracaoPlanejadaSeg} duracaoSeg={sessao.duracaoPlanejadaSeg} apagado={pausada || acabou} />
          </Pressable>
        )}
        {tamanho > 0 && (
          <NumeroPixel
            valor={formatarTempo(restante)}
            tamanho={56}
            centrado
            cor={pausada ? cores.decorativo : cores.creme}
            rotulo={`${formatarTempo(restante)}${pausada ? ', pausado' : ''}`}
          />
        )}
      </View>

      <View style={estilos.rodape}>
        {foco.falha && <Text style={estilos.erro} accessibilityRole="alert">Não deu para salvar; tente de novo.</Text>}
        {chamada}
        {/* Foco e pausa têm um rodapé da mesma altura (uma linha de botões): o dial não muda de tamanho ao trocar de fase. */}
        {!acabou && !emFoco && (
          <View style={estilos.botoesDaChamada}>
            <View style={estilos.botao}>
              <BotaoPrincipal rotulo="ENCERRAR" variante="secundario" aoPressionar={encerrar} />
            </View>
            <View style={estilos.botao}>
              <BotaoPrincipal rotulo="PULAR PAUSA" variante="secundario" aoPressionar={() => foco.pularPausa(sessao.tarefaId)} />
            </View>
          </View>
        )}
        {!acabou && emFoco && <BotaoPrincipal rotulo="ENCERRAR" variante="secundario" aoPressionar={encerrar} />}
      </View>
      {dica.pendente && emFoco && !acabou && alvoDaDica && (
        <Balao
          titulo="DICAS DO FOCO"
          itens={['Toque no dial para pausar e retomar.', 'Deite o celular para virar um relógio de mesa.', 'Pode sair desta tela: o tempo continua.']}
          alvo={alvoDaDica}
          topoLivre={insets.top}
          centroDaSeta={alvoDaDica.centroDaSeta}
          aoFechar={dica.marcarComoVista}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, paddingHorizontal: espaco.telaDeFoco, gap: espaco.entreCards },
  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  redondo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card, alignItems: 'center', justifyContent: 'center' },
  tarefa: { alignItems: 'center', gap: 4 },
  titulo: { fontFamily: fontes.texto, fontSize: 20, lineHeight: 27, textAlign: 'center', color: cores.creme },
  espacoDoDial: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: ESPACO_DIAL_TEMPO },
  seta: { marginRight: 4 },
  rodape: { gap: 10 },
  textosDaChamada: { gap: 2 },
  botoesDaChamada: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1 },
  chamada: { gap: 10, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: cores.creme },
  tituloDaChamada: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1.5, color: cores.textoSobreCreme },
  textoDaChamada: { fontFamily: fontes.texto, fontSize: 12, color: cores.textoSobreCreme },
  erro: { fontFamily: fontes.texto, fontSize: 12, textAlign: 'center', color: cores.creme },
});
