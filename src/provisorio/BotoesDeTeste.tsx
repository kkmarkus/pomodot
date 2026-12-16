import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BotaoPrincipal } from '../componentes/BotaoPrincipal';
import { useBanco } from '../contexto/BancoContexto';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { apagarTudo, criarExemplos } from './exemplos';

// Só em desenvolvimento (os Ajustes o carregam com `require` dentro de `__DEV__`): não vai para o APK.
export function BotoesDeTeste() {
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
  secao: { gap: 8 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  descricao: { fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.textoSecundario },
});
