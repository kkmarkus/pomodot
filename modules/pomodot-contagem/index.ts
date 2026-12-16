import { requireOptionalNativeModule } from 'expo';

interface ModuloDaContagem {
  // Versão 2 (a partir do build de 17/12): aceita a cor de destaque. Sem a propriedade, é a versão 1.
  versao?: number;
  mostrar(tag: string, canalId: string, titulo: string, corpo: string, fimMs: number, url: string, cor?: string): boolean;
}

// `null` onde o módulo nativo não existe (Expo Go, um build antigo, web): quem usa cai para a notificação comum.
export default requireOptionalNativeModule<ModuloDaContagem>('PomodotContagem');
