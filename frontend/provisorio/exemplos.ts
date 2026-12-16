// PROVISÓRIO (Etapa 4): dados de exemplo para ver a lista funcionando antes de existir a tela
// Nova tarefa (Etapa 5). Apagar a pasta src/provisorio e o uso em Ajustes na Etapa 5.
import type { Banco } from '../../backend/dados/banco';
import { criarSessoesRepositorio } from '../../backend/dados/sessoesRepositorio';
import { criarTarefasRepositorio, type DadosTarefa } from '../../backend/dados/tarefasRepositorio';
import { proximaOcorrencia, type Recorrencia } from '../../backend/regras/recorrencia';
import { hojeDe, paraIso, somarDias } from '../../backend/utils/datas';

export async function apagarTudo(banco: Banco) {
  await banco.execAsync('DELETE FROM sessoes; DELETE FROM tarefas;');
}

export async function criarExemplos(banco: Banco, agora: Date) {
  const tarefas = criarTarefasRepositorio(banco);
  const sessoes = criarSessoesRepositorio(banco);
  const hoje = hojeDe(agora);
  const dia = (n: number) => paraIso(somarDias(hoje, n));
  const criada = agora.toISOString();

  const nova = async (dados: DadosTarefa) => (await tarefas.criar(dados, criada)).id;
  const foco = async (tarefaId: number, minutos: number, estado: 'completa' | 'interrompida' = 'completa') => {
    const s = await sessoes.iniciar({ tarefaId, fase: 'foco', duracaoPlanejadaSeg: 1500 }, new Date(agora.getTime() - 3600_000).toISOString());
    await sessoes.salvar({ ...s, estado, fim: agora.toISOString(), focadoSeg: minutos * 60 });
  };

  await nova({ titulo: 'Pagar boleto de luz', estimativa: 0, prazoData: dia(-1) });
  const academia = await nova({ titulo: 'Academia', estimativa: 2, prazoData: dia(-3) });
  for (let i = 0; i < 3; i++) await foco(academia, 25); // 3 de 2: aparece um ponto a mais
  const calculo = await nova({ titulo: 'Estudar cálculo', estimativa: 4, prazoData: dia(0), prazoHora: '14:00' });
  await foco(calculo, 25);
  await foco(calculo, 25);
  await foco(calculo, 3, 'interrompida'); // menos de 5 min: não conta
  const slides = await nova({ titulo: 'Revisar slides do pitch', estimativa: 3, prazoData: dia(0) });
  await foco(slides, 25);
  await nova({ titulo: 'Ligar para o dentista', estimativa: 0, prazoData: dia(0), prazoHora: '09:00' });
  await nova({ titulo: 'Reunião com a equipe', estimativa: 2, prazoData: dia(1), prazoHora: '10:00' });
  await nova({ titulo: 'Ler capítulo 5', estimativa: 3, prazoData: dia(5) });
  await nova({ titulo: 'Organizar a mesa', estimativa: 1 });
  const projeto = await nova({ titulo: 'Entregar o projeto final da disciplina', estimativa: 10, prazoData: dia(12) });
  for (let i = 0; i < 3; i++) await foco(projeto, 25);

  const violao: Recorrencia = { frequencia: 'semanal', dias: [2, 4] };
  await nova({ titulo: 'Aula de violão', estimativa: 1, prazoData: paraIso(proximaOcorrencia(violao, hoje)), prazoHora: '19:00', recorrencia: violao });
  const aluguel: Recorrencia = { frequencia: 'mensal', diaDoMes: 5 };
  await nova({ titulo: 'Pagar aluguel', estimativa: 0, prazoData: paraIso(proximaOcorrencia(aluguel, hoje)), recorrencia: aluguel });

  const concluidaOntem = await nova({ titulo: 'Enviar relatório', estimativa: 1, prazoData: dia(-1) });
  await tarefas.concluir(concluidaOntem, new Date(agora.getTime() - 20 * 3600_000).toISOString());
  const concluidaAntiga = await nova({ titulo: 'Fazer backup do celular (some da lista: mais de 72h)', estimativa: 1 });
  await tarefas.concluir(concluidaAntiga, new Date(agora.getTime() - 5 * 24 * 3600_000).toISOString());
}
