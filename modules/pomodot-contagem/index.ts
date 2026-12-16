import { requireOptionalNativeModule } from 'expo';

interface ModuloDaContagem {
  mostrar(tag: string, canalId: string, titulo: string, corpo: string, fimMs: number, url: string): boolean;
}

// `null` onde o módulo nativo não existe (Expo Go, um build antigo, web): quem usa cai para a notificação comum.
export default requireOptionalNativeModule<ModuloDaContagem>('PomodotContagem');
