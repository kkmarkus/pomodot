// PROVISÓRIO (Etapa 4): só os botões de dados de exemplo. A tela real é da Etapa 9.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotaoPrincipal } from '../../componentes/BotaoPrincipal';
import { useBanco } from '../../contexto/BancoContexto';
import { apagarTudo, criarExemplos } from '../../provisorio/exemplos';
import { cores } from '../../tema/cores';
import { fontes } from '../../tema/tipografia';

export default function Ajustes() {
  const insets = useSafeAreaInsets();
  const banco = useBanco();
  const [status, setStatus] = useState('');

  const rodar = (nome: string, acao: () => Promise<void>) => async () => {
    try {
      await acao();
      setStatus(`${nome}: pronto. Abra TAREFAS.`);
    } catch (e) {
      setStatus(`${nome} falhou: ${(e as Error).message}`);
    }
  };

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 24 }]}>
      <Text style={estilos.rotulo}>AJUSTES · PROVISÓRIO</Text>
      <BotaoPrincipal rotulo="CRIAR TAREFAS DE EXEMPLO" variante="destaque" aoPressionar={rodar('Exemplos', () => criarExemplos(banco, new Date()))} />
      <BotaoPrincipal rotulo="APAGAR TODAS AS TAREFAS" variante="secundario" aoPressionar={rodar('Apagar', () => apagarTudo(banco))} />
      {status !== '' && <Text style={estilos.status}>{status}</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, paddingHorizontal: 16, gap: 12 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  status: { fontFamily: fontes.texto, fontSize: 12, color: cores.creme },
});
