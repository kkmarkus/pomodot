import {
  comparar, dataLocalDe, deIso, diaDaSemana, diasNoMes, ehValida, enesimoDiaDaSemana, formatarDia, gradeDoMes, paraIso, proximaDataAnual,
  proximoDiaDaSemana, proximoDiaDoMes, proximoDiaDoMesOuUltimo, somarDias, somarMeses,
} from '../../utils/datas';

describe('datas', () => {
  it('diasNoMes respeita fevereiro bissexto', () => {
    expect(diasNoMes(2026, 2)).toBe(28);
    expect(diasNoMes(2028, 2)).toBe(29);
    expect(diasNoMes(2100, 2)).toBe(28); // século não bissexto
    expect(diasNoMes(2026, 4)).toBe(30);
  });

  it('ehValida recusa o que o Date aceitaria com transbordo', () => {
    expect(ehValida({ ano: 2026, mes: 4, dia: 31 })).toBe(false);
    expect(ehValida({ ano: 2026, mes: 2, dia: 29 })).toBe(false);
    expect(ehValida({ ano: 2028, mes: 2, dia: 29 })).toBe(true);
    expect(ehValida({ ano: 2026, mes: 13, dia: 1 })).toBe(false);
    expect(ehValida({ ano: 2026, mes: 1, dia: 0 })).toBe(false);
    expect(ehValida({ ano: 26, mes: 1, dia: 1 })).toBe(false);
  });

  it('formata', () => {
    expect(paraIso({ ano: 2026, mes: 8, dia: 5 })).toBe('2026-08-05');
    expect(formatarDia({ ano: 2026, mes: 8, dia: 5 })).toBe('05/08/2026');
  });

  it('somarDias atravessa mês e ano', () => {
    expect(somarDias({ ano: 2026, mes: 12, dia: 30 }, 3)).toEqual({ ano: 2027, mes: 1, dia: 2 });
    expect(somarDias({ ano: 2026, mes: 3, dia: 1 }, -1)).toEqual({ ano: 2026, mes: 2, dia: 28 });
  });

  it('somarMeses limita o dia ao tamanho do mês', () => {
    expect(somarMeses({ ano: 2026, mes: 1, dia: 31 }, 1)).toEqual({ ano: 2026, mes: 2, dia: 28 });
    expect(somarMeses({ ano: 2026, mes: 11, dia: 15 }, 3)).toEqual({ ano: 2027, mes: 2, dia: 15 });
  });

  it('comparar e diaDaSemana', () => {
    expect(comparar({ ano: 2026, mes: 8, dia: 11 }, { ano: 2026, mes: 8, dia: 12 })).toBeLessThan(0);
    expect(diaDaSemana({ ano: 2026, mes: 8, dia: 11 })).toBe(2); // terça
  });

  it('proximoDiaDaSemana com e sem hoje', () => {
    const terca = { ano: 2026, mes: 8, dia: 11 };
    expect(proximoDiaDaSemana(terca, 2, true)).toEqual(terca);
    expect(proximoDiaDaSemana(terca, 2, false)).toEqual({ ano: 2026, mes: 8, dia: 18 });
    expect(proximoDiaDaSemana(terca, 5, false)).toEqual({ ano: 2026, mes: 8, dia: 14 });
  });

  it('proximoDiaDoMes pula meses sem o dia', () => {
    expect(proximoDiaDoMes({ ano: 2026, mes: 4, dia: 10 }, 31)).toEqual({ ano: 2026, mes: 5, dia: 31 });
    expect(proximoDiaDoMes({ ano: 2026, mes: 8, dia: 11 }, 11)).toEqual({ ano: 2026, mes: 8, dia: 11 });
    expect(proximoDiaDoMes({ ano: 2026, mes: 8, dia: 11 }, 5)).toEqual({ ano: 2026, mes: 9, dia: 5 });
  });

  it('proximoDiaDoMesOuUltimo usa o último dia do mês quando o dia não existe', () => {
    expect(proximoDiaDoMesOuUltimo({ ano: 2026, mes: 4, dia: 10 }, 31)).toEqual({ ano: 2026, mes: 4, dia: 30 });
    expect(proximoDiaDoMesOuUltimo({ ano: 2027, mes: 2, dia: 1 }, 30)).toEqual({ ano: 2027, mes: 2, dia: 28 });
    expect(proximoDiaDoMesOuUltimo({ ano: 2028, mes: 2, dia: 1 }, 31)).toEqual({ ano: 2028, mes: 2, dia: 29 });
    expect(proximoDiaDoMesOuUltimo({ ano: 2026, mes: 4, dia: 30 }, 31)).toEqual({ ano: 2026, mes: 4, dia: 30 }); // hoje conta
    expect(proximoDiaDoMesOuUltimo({ ano: 2026, mes: 12, dia: 31 }, 15)).toEqual({ ano: 2027, mes: 1, dia: 15 }); // vira o ano
    expect(proximoDiaDoMesOuUltimo({ ano: 2026, mes: 8, dia: 11 }, 5)).toEqual({ ano: 2026, mes: 9, dia: 5 });
  });

  it('proximaDataAnual rola o ano, acha o 29/02 e rejeita dia que nunca existe', () => {
    const hoje = { ano: 2026, mes: 8, dia: 11 };
    expect(proximaDataAnual(20, 12, hoje)).toEqual({ ano: 2026, mes: 12, dia: 20 });
    expect(proximaDataAnual(5, 1, hoje)).toEqual({ ano: 2027, mes: 1, dia: 5 });
    expect(proximaDataAnual(11, 8, hoje)).toEqual(hoje);
    expect(proximaDataAnual(29, 2, hoje)).toEqual({ ano: 2028, mes: 2, dia: 29 });
    expect(proximaDataAnual(31, 4, hoje)).toBeNull();
  });

  it('enesimoDiaDaSemana: agosto/2026 começa no sábado e termina na segunda', () => {
    expect(enesimoDiaDaSemana(2026, 8, 1, 1)).toEqual({ ano: 2026, mes: 8, dia: 3 }); // 1ª segunda
    expect(enesimoDiaDaSemana(2026, 8, 2, 2)).toEqual({ ano: 2026, mes: 8, dia: 11 }); // 2ª terça
    expect(enesimoDiaDaSemana(2026, 8, 4, 4)).toEqual({ ano: 2026, mes: 8, dia: 27 }); // 4ª quinta
    expect(enesimoDiaDaSemana(2026, 8, -1, 5)).toEqual({ ano: 2026, mes: 8, dia: 28 }); // última sexta
    expect(enesimoDiaDaSemana(2026, 8, -1, 1)).toEqual({ ano: 2026, mes: 8, dia: 31 }); // última segunda
    expect(enesimoDiaDaSemana(2026, 8, 5, 1)).toEqual({ ano: 2026, mes: 8, dia: 31 }); // agosto tem 5 segundas
    expect(enesimoDiaDaSemana(2026, 9, 5, 1)).toBeNull(); // setembro só tem 4
  });

  it('deIso lê AAAA-MM-DD e recusa o resto', () => {
    expect(deIso('2026-08-05')).toEqual({ ano: 2026, mes: 8, dia: 5 });
    expect(() => deIso('2026-02-30')).toThrow('Data inválida');
    expect(() => deIso('05/08/2026')).toThrow('Data inválida');
  });

  it('dataLocalDe usa o dia do aparelho, não o do fuso UTC', () => {
    // 23h30 locais de 11/08: em UTC já pode ser dia 12, mas para o usuário ainda é dia 11.
    expect(dataLocalDe(new Date(2026, 7, 11, 23, 30).toISOString())).toEqual({ ano: 2026, mes: 8, dia: 11 });
    expect(dataLocalDe(new Date(2026, 7, 11, 0, 5).toISOString())).toEqual({ ano: 2026, mes: 8, dia: 11 });
  });
});

describe('gradeDoMes', () => {
  it('todo mês tem 6 semanas: o calendário não muda de altura', () => {
    for (const mes of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) expect(gradeDoMes(2026, mes)).toHaveLength(6);
    expect(gradeDoMes(2026, 2).flat().filter(Boolean)).toHaveLength(28); // fevereiro de 4 semanas exatas
  });

  it('começa no dia da semana certo e fecha semanas inteiras', () => {
    const dezembro = gradeDoMes(2026, 12); // 1º de dezembro de 2026 é terça
    expect(dezembro[0].map((d) => d?.dia ?? null)).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(dezembro.every((s) => s.length === 7)).toBe(true);
    expect(dezembro.flat().filter(Boolean)).toHaveLength(31);
    expect(gradeDoMes(2028, 2).flat().filter(Boolean)).toHaveLength(29);
  });
});
