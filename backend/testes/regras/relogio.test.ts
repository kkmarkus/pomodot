import {
  ANEIS, CASA_DO_NUMERO, RAIOS, anelDoToque, anguloDoPonto, destinoDoImpulso, deslocamento, numerosVisiveis, pontoNoAnel, posicaoNoImpulso, valorCircular,
  velocidadeDoAnel, quadroDoToque, IDA_DA_BOLINHA_MS, VOLTA_DA_BOLINHA_MS,
  desvioNoGiro,
} from '../../regras/relogio';

const LADO = 300;

describe('relógio de anéis', () => {
  it('mede o ângulo a partir do canto inferior direito', () => {
    expect(anguloDoPonto(0, LADO, LADO)).toBeCloseTo(0);
    expect(anguloDoPonto(LADO, 0, LADO)).toBeCloseTo(90);
    const p = pontoNoAnel(45, 200, LADO);
    expect(anguloDoPonto(p.x, p.y, LADO)).toBeCloseTo(45);
  });

  it('escolhe o anel pela distância do canto', () => {
    const em = (r: number) => {
      const p = pontoNoAnel(45, r * LADO, LADO);
      return anelDoToque(p.x, p.y, LADO);
    };
    expect([em(0.83), em(0.55), em(0.1), em(1.2)]).toEqual(['hora', 'minuto', null, null]);
  });

  it('o número acompanha o dedo: subir o dedo traz o valor anterior para o marcador', () => {
    expect(deslocamento(45, 69, 12)).toBeCloseTo(-2);
    expect(deslocamento(45, 25, 10)).toBeCloseTo(2);
  });

  it('o valor dá a volta', () => {
    expect([valorCircular(24, 24), valorCircular(-1, 24), valorCircular(60, 60), valorCircular(-1.2, 60)]).toEqual([0, 23, 0, 59]);
  });

  it('mostra os vizinhos do valor atual, com o escolhido no marcador', () => {
    const horas = numerosVisiveis(0, 'hora');
    expect(horas.map((n) => n.valor)).toEqual([21, 22, 23, 0, 1, 2, 3]);
    expect(horas.find((n) => n.valor === 0)?.angulo).toBe(45);
    expect(numerosVisiveis(59, 'minuto').map((n) => n.valor)).toEqual([55, 56, 57, 58, 59, 0, 1, 2, 3]);
  });

  it('o destaque do escolhido não cobre os vizinhos, mesmo num celular estreito', () => {
    for (const anel of ['hora', 'minuto'] as const) {
      const raio = (anel === 'hora' ? RAIOS.numeroHora : RAIOS.numeroMinuto) * 360;
      const distancia = 2 * raio * Math.sin((ANEIS[anel].passo * Math.PI) / 360);
      // metade do destaque + metade de um número de dois dígitos (~10) + folga
      expect(distancia).toBeGreaterThanOrEqual(CASA_DO_NUMERO / 2 + 10 + 4);
    }
  });
});

describe('impulso do anel', () => {
  it('a velocidade segue o sentido do dedo', () => {
    const p = pontoNoAnel(45, 200, LADO);
    expect(velocidadeDoAnel(p.x, p.y, 1, -1, LADO, 8)).toBeLessThan(0); // subindo: valores anteriores
    expect(velocidadeDoAnel(p.x, p.y, -1, 1, LADO, 8)).toBeGreaterThan(0);
    expect(velocidadeDoAnel(p.x, p.y, 0, 0, LADO, 8)).toBeCloseTo(0);
  });

  it('para num número inteiro, sem passar de uma volta', () => {
    expect(destinoDoImpulso(10.4, 0, 60)).toBe(10);
    expect(destinoDoImpulso(10.4, 0.001, 60)).toBe(10);
    expect(destinoDoImpulso(10, 0.1, 60)).toBe(40);
    expect(destinoDoImpulso(10, -5, 60)).toBe(-50);
  });

  it('freia até o destino', () => {
    expect([posicaoNoImpulso(0, 30, 0), posicaoNoImpulso(0, 30, 1), posicaoNoImpulso(0, 30, 2)]).toEqual([0, 30, 30]);
    expect(posicaoNoImpulso(0, 30, 0.5)).toBeGreaterThan(15);
  });
});

describe('toque num número', () => {
  it('a bolinha vai até o número e volta com ele ao marcador', () => {
    expect(quadroDoToque(10, 3, 0)).toEqual({ posicao: 10, desvio: 0, fim: false });
    expect(quadroDoToque(10, 3, IDA_DA_BOLINHA_MS)).toEqual({ posicao: 10, desvio: 3, fim: false });
    expect(quadroDoToque(10, 3, IDA_DA_BOLINHA_MS + VOLTA_DA_BOLINHA_MS)).toEqual({ posicao: 13, desvio: 0, fim: true });
  });

  it('na volta a bolinha fica em cima do número escolhido', () => {
    const { posicao, desvio } = quadroDoToque(10, -2, IDA_DA_BOLINHA_MS + 100);
    expect(posicao + desvio).toBeCloseTo(8);
  });
});

describe('bolinha no arraste', () => {
  it('fica no marcador parada e segue o número que está saindo', () => {
    expect(desvioNoGiro(10)).toBeCloseTo(0);
    expect(10.1 + desvioNoGiro(10.1)).toBeCloseTo(10, 2); // ainda em cima do 10
    expect(10.9 + desvioNoGiro(10.9)).toBeCloseTo(11, 2); // já em cima do 11
  });

  it('passa de um número ao outro sem saltar', () => {
    for (let p = 10; p < 12; p += 0.01) {
      expect(Math.abs(desvioNoGiro(p + 0.01) - desvioNoGiro(p))).toBeLessThan(0.05);
    }
  });
});
