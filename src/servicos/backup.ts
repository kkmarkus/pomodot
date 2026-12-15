// A parte do backup que fala com o aparelho: arquivo, folha de compartilhar e seletor.
import * as DocumentPicker from 'expo-document-picker';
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

// Devolve o conteúdo do arquivo escolhido, ou null se a pessoa desistiu. Aceita qualquer tipo:
// alguns gerenciadores não marcam .json, e quem decide se serve é a validação.
export async function escolherArquivo(): Promise<string | null> {
  const escolha = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return escolha.canceled ? null : new File(escolha.assets[0].uri).text();
}
