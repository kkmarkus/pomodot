import { useState, type ReactNode } from 'react';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReservaDaNavegacao } from '../../componentes/Navegacao';
import { BotaoPrincipal } from '../../componentes/BotaoPrincipal';
import { CabecalhoDeTela } from '../../componentes/CabecalhoDeTela';
import { DegradeDaNavegacao, DegradeNoTopo } from '../../componentes/Degrades';
import { Interruptor } from '../../componentes/Interruptor';
import { LinhaDeNumero } from '../../componentes/LinhaDeNumero';
import { SecaoDeBackup } from '../../componentes/SecaoDeBackup';
import { SeletorDeCor } from '../../componentes/SeletorDeCor';
import { useSomDeFimDeFase } from '../../servicos/som/useSomDeFimDeFase';
import { useAjustes } from '../../contexto/AjustesContexto';
import { useBanco } from '../../contexto/BancoContexto';
import { apagarTudo, criarExemplos } from '../../provisorio/exemplos';
import type { AjusteDeLigar, AjusteNumerico } from '../../regras/ajustes';
import { cores } from '../../tema/cores';
import { espaco } from '../../tema/espaco';
import { paletas } from '../../tema/paletas';
import { fontes } from '../../tema/tipografia';

const NUMEROS: { chave: AjusteNumerico; nome: string; unidade: string }[] = [
  { chave: 'focoMin', nome: 'Foco', unidade: 'MIN' },
  { chave: 'pausaCurtaMin', nome: 'Pausa curta', unidade: 'MIN' },
  { chave: 'pausaLongaMin', nome: 'Pausa longa', unidade: 'MIN' },
  { chave: 'ciclosAteALonga', nome: 'Ciclos até a longa', unidade: 'X' },
  { chave: 'metaHorasDia', nome: 'Meta diária de foco', unidade: 'H' },
];

// Menor que a distância do título ao topo da lista (~20 dp): em repouso não esmaece nada.
const ALTURA_DO_DEGRADE_NO_TOPO = 12;

export default function Ajustes() {
  const insets = useSafeAreaInsets();
  const reserva = useReservaDaNavegacao();
  const { ajustes, mudar } = useAjustes();
  const { tocar } = useSomDeFimDeFase();
  const cor = paletas.find((p) => p.id === ajustes.corDeDestaque)!;

  const chave = (qual: AjusteDeLigar, nome: string, descricao: string, aoLigar?: () => void) => (
    <View style={estilos.linha}>
      <View style={estilos.textos}>
        <Text style={estilos.nome}>{nome}</Text>
        <Text style={estilos.descricao}>{descricao}</Text>
      </View>
      <Interruptor
        rotulo={nome}
        ligado={ajustes[qual]}
        aoMudar={(v) => {
          mudar(qual, v);
          if (v) aoLigar?.();
        }}
      />
    </View>
  );

  return (
    <View style={estilos.tela}>
      <ScrollView style={[estilos.tela, { marginTop: insets.top }]} contentContainerStyle={[estilos.conteudo, { paddingBottom: 16 + reserva }]}>
        <CabecalhoDeTela titulo="AJUSTES" estilo={estilos.cabecalho} />

        <Secao titulo="POMODORO">
          {NUMEROS.map((n) => (
            <LinhaDeNumero key={n.chave} {...n} valor={ajustes[n.chave]} aoMudar={(v) => mudar(n.chave, v)} />
          ))}
        </Secao>

        <Secao titulo="CICLO">{chave('pausaAutomatica', 'Pausa automática', 'Começa a pausa assim que o foco\u00A0termina.')}</Secao>

        <Secao titulo="SOM">{chave('somAoTerminar', 'Som ao terminar', 'Toca um aviso quando o foco ou a pausa\u00A0termina, com o app aberto.', tocar)}</Secao>

        <Secao titulo="STANDBY">{chave('standby', 'Modo standby', 'Liga ao deitar o celular em paisagem com um pomodoro ativo.')}</Secao>

        <Secao titulo="INÍCIO">{chave('avisos', 'Avisos', 'Card das tarefas atrasadas.')}</Secao>

        <Secao titulo="APARÊNCIA">
          <View style={estilos.cores}>
            <View style={estilos.nomeDaCor}>
              <Text style={estilos.nome}>Cor de destaque</Text>
              <Text style={estilos.rotulo}>{cor.nome.toUpperCase()}</Text>
            </View>
            <SeletorDeCor valor={ajustes.corDeDestaque} aoMudar={(id) => mudar('corDeDestaque', id)} />
          </View>
        </Secao>

        <Secao titulo="DADOS">
          <SecaoDeBackup />
        </Secao>

        <Secao titulo="SOBRE">
          <Pressable accessibilityRole="button" onPress={() => router.push('/licencas')} style={estilos.linha}>
            <Text style={estilos.nome}>Licenças</Text>
            <Text style={estilos.rotulo}>ABRIR</Text>
          </Pressable>
          <View style={estilos.linha}>
            <Text style={estilos.nome}>Versão</Text>
            <Text style={estilos.rotulo}>{Constants.expoConfig?.version ?? '—'}</Text>
          </View>
        </Secao>

        {__DEV__ && <BotoesDeTeste />}
      </ScrollView>
      <DegradeNoTopo altura={ALTURA_DO_DEGRADE_NO_TOPO} topo={insets.top} />
      <DegradeDaNavegacao />
    </View>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={estilos.secao}>
      <Text style={estilos.rotulo}>{titulo}</Text>
      <View style={estilos.caixa}>{children}</View>
    </View>
  );
}

// Só no modo de desenvolvimento: não vão para o APK.
function BotoesDeTeste() {
  const banco = useBanco();
  const [status, setStatus] = useState('');

  const rodar = (nome: string, acao: () => Promise<void>) => async () => {
    try {
      await acao();
      setStatus(`${nome}: pronto.`);
    } catch (e) {
      setStatus(`${nome} falhou: ${(e as Error).message}`);
    }
  };

  return (
    <View style={estilos.secao}>
      <Text style={estilos.rotulo}>TESTE · SÓ EM DESENVOLVIMENTO</Text>
      <BotaoPrincipal rotulo="CRIAR TAREFAS DE EXEMPLO" variante="secundario" aoPressionar={rodar('Exemplos', () => criarExemplos(banco, new Date()))} />
      <BotaoPrincipal rotulo="APAGAR TODAS AS TAREFAS" variante="secundario" aoPressionar={rodar('Apagar', () => apagarTudo(banco))} />
      {status !== '' && <Text style={estilos.descricao}>{status}</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: espaco.tela, paddingTop: 0, paddingBottom: 16, gap: espaco.entreSecoes },
  // 8 dp sob a linha do título: o gap entre seções (16) é maior, então a diferença sai com margem negativa.
  cabecalho: { marginBottom: espaco.baixoDoCabecalho - espaco.entreSecoes },
  secao: { gap: 8 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  caixa: { borderRadius: 20, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card, paddingVertical: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 6 },
  textos: { flex: 1, gap: 2 },
  nome: { fontFamily: fontes.texto, fontSize: 13, color: cores.creme },
  descricao: { fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.textoSecundario },
  cores: { gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  nomeDaCor: { flexDirection: 'row', justifyContent: 'space-between' },
});
