import type { ComponentType, ReactNode } from 'react';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReservaDaNavegacao } from '../../../frontend/componentes/Navegacao';
import { CabecalhoDeTela } from '../../../frontend/componentes/CabecalhoDeTela';
import { DegradeDaNavegacao, DegradeNoTopo } from '../../../frontend/componentes/Degrades';
import { Interruptor } from '../../../frontend/componentes/Interruptor';
import { LinhaDeNumero } from '../../../frontend/componentes/LinhaDeNumero';
import { SecaoDeBackup } from '../../../frontend/componentes/SecaoDeBackup';
import { SeletorDeCor } from '../../../frontend/componentes/SeletorDeCor';
import { useEstadoDasNotificacoes } from '../../../frontend/hooks/useEstadoDasNotificacoes';
import { useSomDeFimDeFase } from '../../../frontend/hooks/useSomDeFimDeFase';
import { useAjustes } from '../../../frontend/contexto/AjustesContexto';
import type { AjusteDeLigar, AjusteNumerico } from '../../../backend/regras/ajustes';
import { alarmeExatoLiberado, pedirAlarmeExato, pedirPermissaoDeNotificar } from '../../../backend/servicos/notificacoes';
import { cores } from '../../../frontend/tema/cores';
import { espaco } from '../../../frontend/tema/espaco';
import { paletas } from '../../../frontend/tema/paletas';
import { fontes } from '../../../frontend/tema/tipografia';

const NUMEROS: { chave: AjusteNumerico; nome: string; unidade: string }[] = [
  { chave: 'focoMin', nome: 'Foco', unidade: 'MIN' },
  { chave: 'pausaCurtaMin', nome: 'Pausa curta', unidade: 'MIN' },
  { chave: 'pausaLongaMin', nome: 'Pausa longa', unidade: 'MIN' },
  { chave: 'ciclosAteALonga', nome: 'Ciclos até a longa', unidade: 'X' },
  { chave: 'metaHorasDia', nome: 'Meta diária de foco', unidade: 'H' },
];

// Só em desenvolvimento (com `__DEV__` falso o Metro apaga o ramo e o `require`): não vão para o APK.
const BotoesDeTeste: ComponentType | null = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- tem de ser `require`: o import estático não sai do pacote
    (require('../../../frontend/provisorio/BotoesDeTeste') as { BotoesDeTeste: ComponentType }).BotoesDeTeste
  : null;

// Menor que a distância do título ao topo da lista (~20 dp): em repouso não esmaece nada.
const ALTURA_DO_DEGRADE_NO_TOPO = 12;

export default function Ajustes() {
  const insets = useSafeAreaInsets();
  const reserva = useReservaDaNavegacao();
  const { ajustes, mudar } = useAjustes();
  const { tocar } = useSomDeFimDeFase();
  const { estado: aparelho, reler } = useEstadoDasNotificacoes();
  const cor = paletas.find((p) => p.id === ajustes.corDeDestaque)!;

  // Ao ligar: pede a permissão de notificar e, no Android, a de alarme exato (sem ela o aviso atrasa
  // minutos). O segundo pedido abre as configurações do sistema.
  const ligarNotificacoes = async () => {
    try {
      if (!(await pedirPermissaoDeNotificar())) {
        Alert.alert('Notificações bloqueadas', 'Libere as notificações do Pomodot nas configurações do aparelho para receber o aviso com o app fechado.');
        return;
      }
      if (!(await alarmeExatoLiberado())) await pedirAlarmeExato();
    } catch (erro) {
      console.error(erro);
    } finally {
      void reler();
    }
  };

  // O interruptor do app pode estar ligado com o aparelho bloqueando: diz isso e leva às configurações.
  const aviso =
    ajustes.notificacoes && aparelho && !aparelho.permitidas
      ? { texto: 'Bloqueadas no aparelho: nenhum aviso vai chegar. Toque aqui para liberar.', abrir: () => void Linking.openSettings() }
      : ajustes.notificacoes && aparelho && !aparelho.alarmeExato
        ? { texto: 'Falta liberar "Alarmes e lembretes": sem isso o aviso pode atrasar. Toque aqui para liberar.', abrir: () => void pedirAlarmeExato().then(reler, console.error) }
        : null;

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

        <Secao titulo="AVISO COM O APP FECHADO">
          {chave('notificacoes', 'Notificações', 'Avisa quando o foco ou a pausa\u00A0termina, mesmo com a tela bloqueada.', () => void ligarNotificacoes())}
          {aviso && (
            <Pressable accessibilityRole="button" onPress={aviso.abrir} style={estilos.linha}>
              <Text style={estilos.alerta}>{aviso.texto}</Text>
            </Pressable>
          )}
          {chave('vibracao', 'Vibração', 'Vibra junto com o aviso.')}
          {chave('acompanhamento', 'Foco nas notificações', 'Mostra até que horas vai o foco quando você sai da tela do\u00A0Foco.')}
        </Secao>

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

        {BotoesDeTeste && <BotoesDeTeste />}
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
  alerta: { flex: 1, fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.creme },
  descricao: { fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.textoSecundario },
  cores: { gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  nomeDaCor: { flexDirection: 'row', justifyContent: 'space-between' },
});
