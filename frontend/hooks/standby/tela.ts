import { useEffect, useRef } from 'react';
import * as Brightness from 'expo-brightness';
import { NavigationBar } from 'expo-navigation-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { AppState } from 'react-native';

const BRILHO_DO_STANDBY = 0.15;

// Brilho é só da janela do app. Se o aparelho não deixar mexer, o Standby segue sem reduzir.
async function escurecer() {
  try {
    const atual = await Brightness.getBrightnessAsync();
    await Brightness.setBrightnessAsync(Math.min(atual, BRILHO_DO_STANDBY));
  } catch (erro) {
    console.warn(erro);
  }
}

const restaurarBrilho = () => Brightness.restoreSystemBrightnessAsync().catch((erro) => console.warn(erro));

// Desfaz o que o Standby mudou no aparelho. Também roda na abertura do app: recarregar no meio
// do Standby manteria a tela escura e sem a barra de navegação.
export function restaurarTela() {
  NavigationBar.setHidden(false);
  void restaurarBrilho();
}

// Enquanto `ativo`: tela deitada (o Android escolhe o lado), sem a barra de navegação (um deslize
// da borda a mostra por um instante) e com brilho reduzido. Ao sair, ao desmontar ou com o app
// fora de vista, tudo volta.
export function useTelaDeStandby(ativo: boolean, aoNaoGirar: () => void) {
  const falhou = useRef(aoNaoGirar);
  useEffect(() => {
    falhou.current = aoNaoGirar;
  });

  useEffect(() => {
    if (!ativo) return;
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch((erro) => {
      console.warn(erro);
      falhou.current();
    });
    const entrar = () => {
      NavigationBar.setHidden(true);
      void escurecer();
    };
    entrar();
    const inscricao = AppState.addEventListener('change', (situacao) => (situacao === 'active' ? entrar() : void restaurarBrilho()));
    return () => {
      inscricao.remove();
      // Nunca unlockAsync: com o giro automático ligado, o app inteiro passaria a girar.
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((erro) => console.warn(erro));
      restaurarTela();
    };
  }, [ativo]);
}
