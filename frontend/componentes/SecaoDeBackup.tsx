import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAjustes } from '../contexto/AjustesContexto';
import { useBanco } from '../contexto/BancoContexto';
import { criarBackupRepositorio } from '../../backend/dados/backupRepositorio';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { lerBackup, type DadosDoBackup } from '../../backend/regras/backup';
import { escolherArquivo, exportarBackup } from '../../backend/servicos/backup';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { dataLocalDe, formatarDia } from '../../backend/utils/datas';
import { FolhaDeConfirmacao } from './FolhaDeConfirmacao';

interface Escolhido {
  dados: DadosDoBackup;
  dia: string;
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Exportar e restaurar. Vai dentro da caixa "DADOS" dos Ajustes.
export function SecaoDeBackup() {
  const banco = useBanco();
  const { recarregar } = useAjustes();
  const [aviso, setAviso] = useState<string | null>(null);
  const [escolhido, setEscolhido] = useState<Escolhido | null>(null);
  const [ocupado, setOcupado] = useState(false); // toque duplo abriria duas folhas do sistema

  const fazer = async (acao: () => Promise<void>, falha: string) => {
    if (ocupado) return;
    setOcupado(true);
    setAviso(null);
    try {
      await acao();
    } catch (erro) {
      console.error(erro);
      // Em desenvolvimento o motivo vai junto, para dar para relatar sem olhar o terminal.
      setAviso(__DEV__ ? `${falha} (${(erro as Error).message})` : falha);
    } finally {
      setOcupado(false);
    }
  };

  const exportar = () => fazer(() => exportarBackup(banco, new Date()), 'Não deu para exportar.');

  const escolher = () =>
    fazer(async () => {
      if (await criarSessoesRepositorio(banco).buscarAtiva()) return setAviso('Encerre o pomodoro em andamento antes de restaurar.');
      const conteudo = await escolherArquivo();
      if (conteudo === null) return;
      const lido = lerBackup(conteudo);
      if (!lido.ok) return setAviso(lido.motivo);
      setEscolhido({ dados: lido.dados, dia: formatarDia(dataLocalDe(lido.criadoEm)) });
    }, 'Não deu para ler o arquivo.');

  const restaurar = () => {
    const { dados } = escolhido!;
    setEscolhido(null);
    void fazer(async () => {
      await criarBackupRepositorio(banco).substituirTudo(dados);
      await recarregar();
      setAviso('Backup restaurado.');
    }, 'Não deu para restaurar. Nada foi alterado.');
  };

  const linha = (nome: string, acao: string, aoPressionar: () => void) => (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: ocupado }} onPress={aoPressionar} style={estilos.linha}>
      <Text style={estilos.nome}>{nome}</Text>
      <Text style={estilos.acao}>{acao}</Text>
    </Pressable>
  );

  return (
    <View>
      {linha('Exportar backup', 'SALVAR', exportar)}
      {linha('Restaurar backup', 'ESCOLHER', escolher)}
      {aviso && <Text style={estilos.aviso} accessibilityRole="alert">{aviso}</Text>}
      <FolhaDeConfirmacao
        visivel={escolhido !== null}
        rotulo={`RESTAURAR BACKUP DE ${escolhido?.dia ?? ''}`}
        titulo={
          escolhido
            ? `${contar(escolhido.dados.tarefas.length, 'tarefa', 'tarefas')} e ${contar(escolhido.dados.sessoes.length, 'sessão', 'sessões')}. O que está no app agora será apagado.`
            : ''
        }
        textoDoConfirmar="RESTAURAR"
        aoCancelar={() => setEscolhido(null)}
        aoConfirmar={restaurar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 16 },
  nome: { fontFamily: fontes.texto, fontSize: 13, color: cores.creme },
  acao: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  aviso: { paddingHorizontal: 16, paddingVertical: 8, fontFamily: fontes.texto, fontSize: 11, lineHeight: 16, color: cores.creme },
});
