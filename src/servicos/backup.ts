// A parte do backup que fala com o aparelho: arquivo, folha de compartilhar e seletor.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { criarBackupRepositorio } from '../dados/backupRepositorio';
import type { Banco } from '../dados/banco';
import { montarBackup } from '../regras/backup';
import { hojeDe, paraIso } from '../utils/datas';

// Grava no cache e abre a folha de compartilhar: a pessoa escolhe onde guardar.
export async function exportarBackup(banco: Banco, agora: Date): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhar não está disponível neste aparelho');
  const arquivo = new File(Paths.cache, `pomodot-${paraIso(hojeDe(agora))}.json`);
  arquivo.create({ overwrite: true });
  await arquivo.write(montarBackup(await criarBackupRepositorio(banco).ler(), agora));
  await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/json', dialogTitle: 'Salvar backup do Pomodot' });
}

// Devolve o conteúdo do arquivo escolhido, ou null se a pessoa desistiu. O seletor é o do próprio
// módulo de arquivos: no Expo Go, a cópia que outro seletor faz no cache não tem permissão de
// leitura. Aceita qualquer tipo (alguns gerenciadores não marcam .json); quem decide é a validação.
export async function escolherArquivo(): Promise<string | null> {
  const escolha = await File.pickFileAsync();
  return escolha.canceled ? null : escolha.result.text();
}
