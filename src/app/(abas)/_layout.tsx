import { TopTabs, type MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { Navegacao, type ItemNavegacao } from '../../componentes/Navegacao';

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
