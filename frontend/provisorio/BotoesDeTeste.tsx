import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { restanteSeg } from '../../backend/regras/pomodoro';
import { criarTarefasRepositorio } from '../../backend/dados/tarefasRepositorio';
import { agendarLembreteDeTeste, agendarTeste, diagnosticar, mostrarAcompanhamento, notificarAgora } from '../../backend/servicos/notificacoes';
import { BotaoPrincipal } from '../componentes/BotaoPrincipal';
import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { apagarTudo, criarExemplos } from './exemplos';

// Só em desenvolvimento (os Ajustes o carregam com `require` dentro de `__DEV__`): não vai para o APK.
export function BotoesDeTeste() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const [status, setStatus] = useState('');

  // Acelerar o timer = empurrar o início da sessão ativa para trás. O fim previsto vem do início, então
  // o Foco, o som e os avisos agendados reagem sozinhos, como se o tempo tivesse passado. Volte à tela
  // do Foco depois: ela relê a sessão ao abrir.
  const adiantar = async (aoAdiantar: (restante: number) => number) => {
    const repo = criarSessoesRepositorio(banco);
    const ativa = await repo.buscarAtiva();
    if (!ativa) throw new Error('não há sessão ativa');
    if (ativa.pausadoDesde) throw new Error('a sessão está pausada: retome antes');
    const seg = aoAdiantar(restanteSeg(ativa, new Date()));
    await repo.salvar({ ...ativa, inicio: new Date(Date.parse(ativa.inicio) - seg * 1000).toISOString() });
  };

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
      <Text style={estilos.rotulo}>TIMER</Text>
      <BotaoPrincipal rotulo="ADIANTAR 1 MIN" variante="secundario" aoPressionar={rodar('Adiantado 1 min', () => adiantar(() => 60))} />
      <BotaoPrincipal rotulo="FALTAM 10 S" variante="secundario" aoPressionar={rodar('Faltam 10 s', () => adiantar((restante) => Math.max(0, restante - 10)))} />
      <Text style={estilos.rotulo}>NOTIFICAÇÕES</Text>
      <BotaoPrincipal rotulo="NOTIFICAR AGORA" variante="secundario" aoPressionar={rodar('Notificação enviada', notificarAgora)} />
      <BotaoPrincipal rotulo="AGENDAR PARA 15 S (BLOQUEIE A TELA)" variante="secundario" aoPressionar={rodar('Agendada para 15 s', () => agendarTeste(15, ajustes.vibracao))} />
      <BotaoPrincipal
        rotulo="ACOMPANHAMENTO COM CONTAGEM DE 2 MIN"
        variante="secundario"
        aoPressionar={rodar('Acompanhamento mostrado', () =>
          mostrarAcompanhamento({ titulo: 'Foco em andamento', corpo: 'Teste: termina em 2 min. Toque para voltar.', fimMs: Date.now() + 120_000 }),
        )}
      />
      <BotaoPrincipal
        rotulo="LEMBRETE DA 1ª TAREFA EM 15 S"
        variante="secundario"
        aoPressionar={rodar('Lembrete agendado para 15 s', async () => {
          const abertas = (await criarTarefasRepositorio(banco).listar()).filter((t) => !t.concluidaEm);
          if (abertas.length === 0) throw new Error('crie uma tarefa antes');
          const t = abertas[0];
          await agendarLembreteDeTeste(
            t.id,
            t.titulo,
            t.estimativa === 0 ? 'Lembrete de hoje' : `Hora de começar · ${t.estimativa} pomodoro${t.estimativa === 1 ? '' : 's'}`,
            t.estimativa === 0 ? 'lembreteSimples' : 'lembreteFoco',
            15,
          );
        })}
      />
      <BotaoPrincipal
        rotulo="DIAGNÓSTICO"
        variante="secundario"
        aoPressionar={async () => setStatus(await diagnosticar())}
      />
      {status !== '' && <Text style={estilos.descricao}>{status}</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: 8 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  descricao: { fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.textoSecundario },
});
