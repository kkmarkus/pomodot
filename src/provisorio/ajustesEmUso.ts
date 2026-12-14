// PROVISÓRIO (Etapa 6): tempos curtos para testar o ciclo no Expo Go. Voltar para `false` antes
// de fechar a etapa. A Etapa 9 troca este arquivo pela leitura dos Ajustes.
import { AJUSTES_PADRAO, type Ajustes } from '../regras/ajustes';

const MODO_RAPIDO = false;

export const AJUSTES_EM_USO: Ajustes =
  __DEV__ && MODO_RAPIDO ? { ...AJUSTES_PADRAO, focoMin: 2, pausaCurtaMin: 1, pausaLongaMin: 2 } : AJUSTES_PADRAO;
