import { router, usePathname } from 'expo-router';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { podeEntrarEmStandby } from '../../backend/regras/standby';
import { useHaSessaoAtiva } from '../hooks/useHaSessaoAtiva';
import { usePosicaoDoCelular } from '../hooks/standby/sensor';

// Fora do Foco: deitar o celular com um pomodoro ativo abre o Foco já em Standby. Só vale a
// passagem de retrato para paisagem, para não voltar sozinho depois de a pessoa sair.
export function GatilhoDoStandby() {
  const banco = useBanco();
  const { ajustes } = useAjustes();
  const noFoco = usePathname() === '/foco'; // lá quem cuida é a própria tela
  // Sem pomodoro ativo o Standby não tem o que mostrar: o acelerômetro fica desligado (bateria).
  const haSessao = useHaSessaoAtiva();

  usePosicaoDoCelular(ajustes.standby && !noFoco && haSessao, null, (nova, anterior) => {
    if (anterior !== 'retrato' || nova !== 'paisagem') return;
    criarSessoesRepositorio(banco).buscarAtiva().then(
      (ativa) => {
        if (podeEntrarEmStandby(ajustes.standby, ativa)) router.push({ pathname: '/foco', params: { standby: '1' } });
      },
      (erro) => console.error(erro),
    );
  });

  return null;
}
