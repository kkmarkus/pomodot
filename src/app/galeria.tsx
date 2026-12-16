import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

// A galeria é só para desenvolvimento. Com `__DEV__` falso (o APK), o Metro apaga o ramo e o
// `require` junto, então o código dela nem entra no pacote; a rota vira um redirecionamento.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- tem de ser `require`: o import estático não sai do pacote
const Galeria: ComponentType | null = __DEV__ ? (require('../../frontend/provisorio/Galeria') as { default: ComponentType }).default : null;

export default function RotaDaGaleria() {
  return Galeria ? <Galeria /> : <Redirect href="/" />;
}
