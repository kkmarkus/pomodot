// Liga as regras do timer ao banco. Cada ação relê a sessão ativa e grava na hora, então o
// app pode fechar em qualquer ponto.
import { ErroSessaoAtiva, type FaseSessao, type Sessao, type SessoesRepositorio } from '../../dados/sessoesRepositorio';
import { AJUSTES_PADRAO, type Ajustes } from '../../regras/ajustes';
import { duracaoDaFase, encerrar, fimDoDia, inicioDoDia, pausar, proximaPausa, retomar, venceu } from '../../regras/pomodoro';

export function criarCicloPomodoro(repo: SessoesRepositorio, ajustes: Ajustes = AJUSTES_PADRAO) {
  const doDia = (agora: Date) => repo.listarEntre(inicioDoDia(agora), fimDoDia(agora));

  const iniciar = async (tarefaId: number, fase: FaseSessao, quando: Date): Promise<Sessao> => {
    try {
      return await repo.iniciar({ tarefaId, fase, duracaoPlanejadaSeg: duracaoDaFase(fase, ajustes) }, quando.toISOString());
    } catch (erro) {
      // Toque duplo: a primeira chamada já iniciou.
      if (!(erro instanceof ErroSessaoAtiva)) throw erro;
      return (await repo.buscarAtiva())!;
    }
  };

  const fechar = async (s: Sessao, quando: Date): Promise<Sessao> => {
    const fechada = encerrar(s, quando);
    await repo.salvar(fechada);
    return fechada;
  };

  // Acerta o que aconteceu enquanto ninguém olhava. Com pausa automática, a corrente vai no
  // máximo do foco até a pausa dele.
  async function sincronizar(agora: Date): Promise<{ ativa: Sessao | null; fechada: Sessao | null }> {
    let ativa = await repo.buscarAtiva();
    if (!ativa || !venceu(ativa, agora)) return { ativa, fechada: null };
    let fechada = await fechar(ativa, agora);
    ativa = null;
    if (fechada.fase === 'foco' && ajustes.pausaAutomatica) {
      const fimDoFoco = new Date(fechada.fim!);
      ativa = await iniciar(fechada.tarefaId, proximaPausa(await doDia(fimDoFoco), ajustes), fimDoFoco);
      if (venceu(ativa, agora)) {
        fechada = await fechar(ativa, agora);
        ativa = null;
      }
    }
    return { ativa, fechada };
  }

  return {
    doDia,
    sincronizar,

    async iniciarFoco(tarefaId: number, agora: Date): Promise<Sessao> {
      const { ativa } = await sincronizar(agora);
      return ativa ?? iniciar(tarefaId, 'foco', agora);
    },

    async iniciarPausa(tarefaId: number, agora: Date): Promise<Sessao> {
      const { ativa } = await sincronizar(agora);
      return ativa ?? iniciar(tarefaId, proximaPausa(await doDia(agora), ajustes), agora);
    },

    async alternarPausa(agora: Date): Promise<Sessao | null> {
      const { ativa, fechada } = await sincronizar(agora);
      if (!ativa) return fechada;
      const nova = ativa.pausadoDesde ? retomar(ativa, agora) : pausar(ativa, agora);
      await repo.salvar(nova);
      return nova;
    },

    async encerrar(agora: Date): Promise<Sessao | null> {
      const ativa = await repo.buscarAtiva();
      return ativa ? fechar(ativa, agora) : null;
    },
  };
}

export type CicloPomodoro = ReturnType<typeof criarCicloPomodoro>;
