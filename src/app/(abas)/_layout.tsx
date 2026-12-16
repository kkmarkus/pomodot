import { useEffect } from 'react';
import { router } from 'expo-router';
import { TopTabs, type MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { Navegacao, type ItemNavegacao } from '../../../frontend/componentes/Navegacao';
import { useBanco } from '../../../frontend/contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../../backend/dados/sessoesRepositorio';

const ESPERA_ANTES_DO_FOCO_MS = 500;

const ITENS: ItemNavegacao[] = [
  { chave: 'index', rotulo: 'INÍCIO', icone: 'inicio' },
  { chave: 'tarefas', rotulo: 'TAREFAS', icone: 'tarefas' },
  { chave: 'estatisticas', rotulo: 'ESTATÍSTICAS', icone: 'estatisticas' },
  { chave: 'ajustes', rotulo: 'AJUSTES', icone: 'ajustes' },
];

// Abas de topo (com gesto de arrastar) com a barra desenhada embaixo pela cápsula.
// `position` é a página em fração a cada quadro do arrasto (`state.index` só muda ao assentar);
// ela vai direto para a cápsula, que a liga a transformações nativas.
export default function LayoutAbas() {
  const banco = useBanco();
  // App reaberto no meio de um pomodoro: volta direto para ele. A espera deixa o Início
  // aparecer antes, para o Foco entrar esmaecendo em vez de surgir de uma vez.
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    criarSessoesRepositorio(banco).buscarAtiva().then(
      (ativa) => {
        if (ativa) espera = setTimeout(() => router.push('/foco'), ESPERA_ANTES_DO_FOCO_MS);
      },
      (erro) => console.error(erro),
    );
    return () => clearTimeout(espera);
  }, [banco]);

  return (
    <TopTabs
      tabBarPosition="bottom"
      screenOptions={{ swipeEnabled: true }}
      tabBar={({ state, navigateToTab, insets, position }: MaterialTopTabBarProps) => (
        <Navegacao
          itens={ITENS}
          ativo={state.index}
          posicao={position}
          margemInferior={insets.bottom}
          aoSelecionar={(i) => navigateToTab(state.routes[i].key)}
        />
      )}
    >
      {ITENS.map((item) => (
        <TopTabs.Screen key={item.chave} name={item.chave} options={{ title: item.rotulo }} />
      ))}
    </TopTabs>
  );
}
