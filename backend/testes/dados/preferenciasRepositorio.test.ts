import { migrar } from '../../dados/migracoes/migrar';
import { criarPreferenciasRepositorio } from '../../dados/preferenciasRepositorio';
import { criarBancoDeTeste } from './bancoDeTeste';

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  return criarPreferenciasRepositorio(banco);
}

describe('preferenciasRepositorio', () => {
  it('chave inexistente devolve null', async () => {
    expect(await (await preparar()).obter('foco')).toBeNull();
  });

  it('define, sobrescreve e lista', async () => {
    const repo = await preparar();
    await repo.definir('foco', '25');
    await repo.definir('foco', '30');
    await repo.definir('meta', '4');
    expect(await repo.obter('foco')).toBe('30');
    expect(await repo.listar()).toEqual({ foco: '30', meta: '4' });
  });
});
