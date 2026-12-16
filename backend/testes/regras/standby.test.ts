import { detectorEm, lerPosicao, observar, podeEntrarEmStandby, type Detector, type Posicao } from '../../regras/standby';

const RETRATO = { x: 0, y: 1 };
const PAISAGEM = { x: -1, y: 0.05 };
const DEITADO = { x: 0.05, y: 0.1 };
const MEIO_DO_GIRO = { x: 0.7, y: 0.7 };

// Alimenta o detector a cada 100 ms e devolve o estado final com o instante em que parou.
function correr(d: Detector, leituras: [{ x: number; y: number }, number][], inicio = 0) {
  const mudancas: Posicao[] = [];
  let agora = inicio;
  for (const [leitura, duracao] of leituras) {
    for (const fim = agora + duracao; agora < fim; agora += 100) {
      const novo = observar(d, lerPosicao(leitura), agora);
      if (novo.posicao !== d.posicao) mudancas.push(novo.posicao!);
      d = novo;
    }
  }
  return { d, mudancas, agora };
}

it('lê a posição pela gravidade, para os dois lados', () => {
  expect([PAISAGEM, { x: 1, y: 0 }, RETRATO, DEITADO, MEIO_DO_GIRO].map(lerPosicao)).toEqual(['paisagem', 'paisagem', 'retrato', null, null]);
});

it('só confirma paisagem depois de um segundo e meio seguido', () => {
  expect(correr(detectorEm('retrato'), [[PAISAGEM, 800]]).mudancas).toEqual([]);
  expect(correr(detectorEm('retrato'), [[PAISAGEM, 1700]]).mudancas).toEqual(['paisagem']);
});

it('mexer, deitar ou tremer no limite reinicia a contagem', () => {
  const tremido: [{ x: number; y: number }, number][] = Array.from({ length: 10 }, (_, i) => [i % 2 ? MEIO_DO_GIRO : PAISAGEM, 300]);
  expect(correr(detectorEm('retrato'), tremido).mudancas).toEqual([]);
  expect(correr(detectorEm('retrato'), [[PAISAGEM, 1000], [DEITADO, 200], [PAISAGEM, 1000]]).mudancas).toEqual([]);
});

it('deitado na mesa mantém a posição que tinha; retrato firme sai', () => {
  expect(correr(detectorEm('paisagem'), [[DEITADO, 5000]]).d.posicao).toBe('paisagem');
  expect(correr(detectorEm('paisagem'), [[RETRATO, 1200]]).mudancas).toEqual(['retrato']);
});

it('depois de sair por toque, só entra de novo passando pelo retrato', () => {
  // Saiu tocando fora com o celular ainda deitado de lado: nenhuma mudança, então não volta.
  const parado = correr(detectorEm('paisagem'), [[PAISAGEM, 5000]]);
  expect(parado.mudancas).toEqual([]);
  expect(correr(parado.d, [[RETRATO, 1200], [PAISAGEM, 1700]], parado.agora).mudancas).toEqual(['retrato', 'paisagem']);
});

it('sem saber a posição inicial, a primeira confirmada vale', () => {
  expect(correr(detectorEm(null), [[RETRATO, 1200]]).d.posicao).toBe('retrato');
});

it('entra só com o ajuste ligado e um pomodoro ativo', () => {
  expect([
    podeEntrarEmStandby(true, { estado: 'ativa' }),
    podeEntrarEmStandby(false, { estado: 'ativa' }),
    podeEntrarEmStandby(true, { estado: 'completa' }),
    podeEntrarEmStandby(true, null),
  ]).toEqual([true, false, false, false]);
});
