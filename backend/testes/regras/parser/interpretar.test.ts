import { interpretar, type TarefaInterpretada } from '../../../regras/parser/index';

// Terça-feira, 11/08/2026, 10:30 — fixo para os testes não dependerem do dia em que rodam.
const AGORA = new Date(2026, 7, 11, 10, 30);
const ABRIL = new Date(2026, 3, 10, 10, 30); // sexta, 10/04/2026

const ler = (texto: string, agora = AGORA): TarefaInterpretada => interpretar(texto, agora).tarefas[0];
const prazo = (texto: string, agora = AGORA) => {
  const t = ler(texto, agora);
  return t.prazoHora ? `${t.prazoData} ${t.prazoHora}` : t.prazoData;
};

describe('datas relativas e dias da semana', () => {
  it.each([
    ['reunião hoje', '2026-08-11'],
    ['reunião amanhã', '2026-08-12'],
    ['reunião depois de amanhã', '2026-08-13'],
    ['reunião terça', '2026-08-11'], // dia da semana sozinho pode ser hoje
    ['reunião quarta', '2026-08-12'],
    ['reunião sexta', '2026-08-14'],
    ['reunião SÁBADO', '2026-08-15'],
    ['reunião domingo', '2026-08-16'],
    ['reunião segunda-feira', '2026-08-17'],
    ['reunião próxima terça', '2026-08-18'], // "próxima" nunca é hoje
    ['reunião terça que vem', '2026-08-18'],
    ['reunião próxima sexta', '2026-08-14'], // a primeira sexta depois de hoje
    ['reunião sexta que vem', '2026-08-14'],
    ['reunião em 3 dias', '2026-08-14'],
    ['reunião daqui a 3 dias', '2026-08-14'],
    ['reunião daqui a 2 semanas', '2026-08-25'],
    ['reunião em duas semanas', '2026-08-25'],
    ['reunião daqui a 1 mês', '2026-09-11'],
    ['viagem fim de semana que vem', '2026-08-22'],
    ['viagem fim de semana', '2026-08-15'],
    ['reunião semana que vem', '2026-08-18'],
    ['reunião próxima semana', '2026-08-18'],
  ])('%s', (texto, esperado) => expect(prazo(texto)).toBe(esperado));

  it('"próxima segunda" num domingo é amanhã; "segunda" num domingo também', () => {
    const domingo = new Date(2026, 7, 16, 10, 0);
    expect(prazo('próxima segunda', domingo)).toBe('2026-08-17');
    expect(prazo('segunda', domingo)).toBe('2026-08-17');
    expect(prazo('fim de semana', domingo)).toBe('2026-08-16'); // domingo ainda é fim de semana
    expect(prazo('fim de semana que vem', domingo)).toBe('2026-08-22');
  });

  it('"segunda via" e "segunda opção" não são dia da semana', () => {
    expect(ler('pedir segunda via do boleto')).toMatchObject({ prazoData: null, titulo: 'pedir segunda via do boleto' });
    expect(ler('escolher segunda opção').prazoData).toBeNull();
  });
});

describe('dd/mm, por extenso e "dia N"', () => {
  it.each([
    ['reunião 20/12', '2026-12-20'],
    ['reunião 11/08', '2026-08-11'], // hoje conta
    ['reunião 05/01', '2027-01-05'], // já passou: ano seguinte
    ['reunião 29/02', '2028-02-29'], // próximo 29/02 que existe
    ['reunião 20/07/2027', '2027-07-20'],
    ['reunião 20/07/27', '2027-07-20'], // ano com 2 dígitos
    ['reunião 4 de agosto de 2027', '2027-08-04'],
    ['reunião 20 de dezembro', '2026-12-20'],
    ['reunião 20 de janeiro', '2027-01-20'],
    ['reunião dia 20 de março', '2027-03-20'],
    ['reunião dia 15', '2026-08-15'],
    ['reunião dia 5', '2026-09-05'],
    ['reunião dia 11', '2026-08-11'],
  ])('%s', (texto, esperado) => expect(prazo(texto)).toBe(esperado));

  it('"dia 31" pula para o mês que tem dia 31 (sem transbordar)', () => {
    expect(prazo('pagar dia 31', ABRIL)).toBe('2026-05-31');
    expect(prazo('pagar dia 30', new Date(2026, 1, 10))).toBe('2026-03-30'); // fevereiro não tem
  });

  it('"reunião de clientes" não vira data só por causa do "de"', () => {
    expect(ler('reunião de clientes')).toMatchObject({ prazoData: null, titulo: 'reunião de clientes' });
  });

  it('número solto de dia fora de 1 a 31 não é data', () => {
    expect(ler('reunião dia 45').prazoData).toBeNull();
  });
});

describe('datas inválidas e passadas: aviso com sugestão, nunca correção silenciosa', () => {
  it('31/04 não existe: sem prazo, sugere o último dia do mês', () => {
    const t = ler('reunião 31/04 às 14h');
    expect(t.prazoData).toBeNull();
    expect(t.prazoHora).toBeNull(); // o banco não aceita hora sem data
    expect(t.titulo).toBe('reunião');
    expect(t.avisos).toHaveLength(1);
    expect(t.avisos[0]).toMatchObject({
      codigo: 'data_invalida',
      sugestao: { prazoData: '2027-04-30', prazoHora: '14:00' }, // 30/04/2026 já passou
    });
    expect(t.marcas.map((m) => m.tipo)).toEqual(['hora']); // a data inválida não fica "reconhecida"
  });

  it('31/02 e 29/02/2027 sugerem o último dia do mês', () => {
    expect(ler('x 31/02').avisos[0].sugestao?.prazoData).toBe('2027-02-28');
    expect(ler('x 29/02/2027').avisos[0].sugestao?.prazoData).toBe('2027-02-28');
  });

  it.each(['x 45/13', 'x 0/5', 'x 10/00', 'x 31 de fevereiro de 2027'])('%s é inválida', (texto) => {
    const t = ler(texto);
    expect(t.prazoData).toBeNull();
    expect(t.avisos[0].codigo).toBe('data_invalida');
  });

  it('data com ano explícito no passado avisa, mas mantém o que foi digitado', () => {
    const t = ler('reunião 20/01/26');
    expect(t.prazoData).toBe('2026-01-20');
    expect(t.avisos.map((a) => a.codigo)).toEqual(['data_passada']);
    expect(ler('reunião 20/07/2024').avisos[0].codigo).toBe('data_passada');
  });

  it('hoje com horário que já passou: mantém hoje e sugere amanhã', () => {
    const t = ler('reunião hoje 9h');
    expect(t).toMatchObject({ prazoData: '2026-08-11', prazoHora: '09:00' });
    expect(t.avisos).toEqual([
      expect.objectContaining({ codigo: 'horario_passado', sugestao: { prazoData: '2026-08-12', prazoHora: '09:00' } }),
    ]);
  });

  it('o mesmo vale para uma data explícita que cai hoje', () => {
    expect(ler('reunião 11/08 às 8h').avisos[0].codigo).toBe('horario_passado');
  });

  it('hora inválida avisa e não vira prazo', () => {
    const t = ler('reunião amanhã 14h99');
    expect(t.avisos[0].codigo).toBe('hora_invalida');
    expect(t).toMatchObject({ prazoData: '2026-08-12', prazoHora: null, titulo: 'reunião' });
  });
});

describe('hora sem data', () => {
  it.each([
    ['reunião 14h', '2026-08-11 14:00'], // ainda não passou: hoje
    ['reunião 10:30', '2026-08-11 10:30'], // o minuto atual ainda conta como hoje
    ['reunião 9h', '2026-08-12 09:00'], // já passou: amanhã, sem aviso (não havia data para contradizer)
    ['ligar à noite', '2026-08-11 20:00'],
    ['reunião amanhã de manhã', '2026-08-12 09:00'],
    ['reunião hoje à noite', '2026-08-11 20:00'],
    ['reunião amanhã às 3 da tarde', '2026-08-12 15:00'],
  ])('%s', (texto, esperado) => expect(prazo(texto)).toBe(esperado));

  it('hora que já passou vira amanhã COM aviso, e a sugestão volta para hoje', () => {
    expect(ler('reunião 9h').avisos).toEqual([
      expect.objectContaining({ codigo: 'hora_ficou_para_amanha', sugestao: { prazoData: '2026-08-11', prazoHora: '09:00' } }),
    ]);
    expect(ler('reunião 14h').avisos).toEqual([]); // ainda dá tempo: sem aviso
  });

  it('recorrência que pula para a próxima ocorrência não avisa (a regra já é essa)', () => {
    expect(ler('aula toda terça às 9h').avisos).toEqual([]);
  });

  it('só "café da manhã" não é horário', () => {
    expect(ler('café da manhã com a equipe')).toMatchObject({ prazoData: null, prazoHora: null });
  });

  it('"3 horas" é duração, não horário', () => {
    expect(ler('estudar 3 horas')).toMatchObject({ prazoData: null, titulo: 'estudar 3 horas' });
  });
});

describe('intervalos: o prazo é a data final', () => {
  it.each([
    ['viagem de 10 a 15/08', '2026-08-15'],
    ['de 15/08 a 20', '2026-08-20'], // o dia solto herda o mês do outro lado
    ['férias do dia 20 ao dia 25 de agosto', '2026-08-25'],
    ['entre 10 e 12 de agosto de 2027', '2027-08-12'],
    ['de 1 a 5 de janeiro', '2027-01-05'], // já passou: os dois lados vão para 2027
    ['de 10 a 15 de dezembro', '2026-12-15'],
    ['de 28/12 a 03/01', '2027-01-03'], // atravessa o réveillon
    ['20/12 a 22/12', '2026-12-22'], // sem "de", só com dd/mm nos dois lados
  ])('%s', (texto, esperado) => expect(prazo(texto)).toBe(esperado));

  it('ano explícito é decisão do usuário: não rola, só avisa', () => {
    const t = ler('de 1 a 5 de janeiro de 2026');
    expect(t.prazoData).toBe('2026-01-05');
    expect(t.avisos.map((a) => a.codigo)).toEqual(['data_passada']);
  });

  it('intervalo invertido avisa e sugere a data final trocada', () => {
    const t = ler('viagem de 25 a 20/08');
    expect(t.prazoData).toBeNull();
    expect(t.avisos[0]).toMatchObject({ codigo: 'intervalo_invertido', sugestao: { prazoData: '2026-08-25' } });
  });

  it('intervalo com data inexistente avisa', () => {
    expect(ler('de 31/04 a 02/05').avisos[0].codigo).toBe('data_invalida');
  });

  it('"de 10 a 15" sem mês não é intervalo de datas', () => {
    expect(ler('reunião de 10 a 15 pessoas')).toMatchObject({ prazoData: null, titulo: 'reunião de 10 a 15 pessoas' });
  });

  it('a hora do intervalo vai junto do prazo', () => {
    expect(prazo('viagem de 10 a 15/08 às 9h')).toBe('2026-08-15 09:00');
  });
});

describe('recorrência', () => {
  it.each([
    ['pagar toda sexta', { frequencia: 'semanal', dias: [5] }, '2026-08-14'],
    ['pagar toda sexta-feira', { frequencia: 'semanal', dias: [5] }, '2026-08-14'],
    ['aula toda terça e quinta', { frequencia: 'semanal', dias: [2, 4] }, '2026-08-11'],
    ['treino todas as segundas, quartas e sextas', { frequencia: 'semanal', dias: [1, 3, 5] }, '2026-08-12'],
    ['treino todas as segundas', { frequencia: 'semanal', dias: [1] }, '2026-08-17'],
    ['tomar água todo dia', { frequencia: 'semanal', dias: [0, 1, 2, 3, 4, 5, 6] }, '2026-08-11'],
    ['remédio diariamente', { frequencia: 'semanal', dias: [0, 1, 2, 3, 4, 5, 6] }, '2026-08-11'],
    ['reunião toda semana', { frequencia: 'semanal', dias: [2] }, '2026-08-11'],
    ['pagar todo dia 15', { frequencia: 'mensal', diaDoMes: 15 }, '2026-08-15'],
    ['pagar todo dia 5', { frequencia: 'mensal', diaDoMes: 5 }, '2026-09-05'],
    ['pagar conta todo mês', { frequencia: 'mensal', diaDoMes: 11 }, '2026-08-11'],
  ])('%s', (texto, recorrencia, primeiraData) => {
    const t = ler(texto);
    expect(t.recorrencia).toEqual(recorrencia);
    expect(t.prazoData).toBe(primeiraData);
  });

  it('com hora: hoje se ainda dá tempo, senão a próxima ocorrência', () => {
    expect(prazo('aula toda terça às 14h')).toBe('2026-08-11 14:00');
    expect(prazo('aula toda terça às 9h')).toBe('2026-08-18 09:00');
    expect(prazo('aula toda terça e quinta às 9h')).toBe('2026-08-13 09:00');
  });

  it('o título fica limpo', () => {
    expect(ler('pagar aluguel toda sexta às 10h').titulo).toBe('pagar aluguel');
    expect(ler('aula toda terça e quinta').titulo).toBe('aula');
  });

  it('"todo dia 5/10" não é recorrência mensal', () => {
    expect(ler('evento todo dia 5/10').recorrencia).toBeNull();
  });

  it('data junto da recorrência é o início: o prazo é a primeira ocorrência a partir dela', () => {
    const t = ler('aula toda terça a partir de 20/08'); // 20/08 é quinta; a terça seguinte é 25/08
    expect(t.prazoData).toBe('2026-08-25');
    expect(t.titulo).toBe('aula');
    expect(ler('aula toda terça 25/08').prazoData).toBe('2026-08-25'); // já é terça: vale o próprio dia
    expect(ler('pagar todo dia 15 a partir de 20/08').prazoData).toBe('2026-09-15');
  });
});

describe('título', () => {
  it.each([
    ['reunião amanhã às 14h', 'reunião'],
    ['reunião dia 20/07 às 14h', 'reunião'],
    ['dentista no sábado às 9h', 'dentista'],
    ['pagar boleto até sexta', 'pagar boleto'],
    ['ir em casa amanhã', 'ir em casa'], // o "em" de dentro do título fica
    ['ir às compras amanhã', 'ir às compras'],
    ['Reunião com João, amanhã', 'Reunião com João'], // acento e maiúscula preservados
    ['entregar para sexta', 'entregar'],
    ['dentista, 25/07 medico', 'dentista, medico'],
    ['comprar pão', 'comprar pão'],
  ])('%s -> %s', (texto, titulo) => expect(ler(texto).titulo).toBe(titulo));

  it('lê uma data por linha; a outra continua no título (o parser não adivinha qual valia)', () => {
    const t = ler('amanhã 20/07 reunião 20/07');
    expect(t.prazoData).toBe('2026-08-12');
    expect(t.titulo).toBe('20/07 reunião 20/07');
  });

  it('só data e hora: título vazio e "não entendi"', () => {
    const r = interpretar('amanhã às 14h', AGORA);
    expect(r.tarefas[0].titulo).toBe('');
    expect(r.naoEntendi).toBe(true);
  });
});

describe('várias linhas e marcadores', () => {
  it('uma tarefa por linha; linha sem data também é tarefa', () => {
    const r = interpretar('dentista amanhã\n\ncomprar pão\nreunião terça', AGORA);
    expect(r.tarefas.map((t) => [t.titulo, t.prazoData])).toEqual([
      ['dentista', '2026-08-12'],
      ['comprar pão', null],
      ['reunião', '2026-08-11'],
    ]);
    expect(r.naoEntendi).toBe(false);
  });

  it.each(['- dentista amanhã', '• dentista amanhã', '* dentista amanhã', '1. dentista amanhã', '2) dentista amanhã'])(
    'marcador de lista: %s',
    (texto) => expect(ler(texto)).toMatchObject({ titulo: 'dentista', prazoData: '2026-08-12' }),
  );

  it('uma linha com várias datas continua sendo uma tarefa só', () => {
    expect(interpretar('20/07 dentista, 25/07 medico', AGORA).tarefas).toHaveLength(1);
  });

  it('texto vazio: nenhuma tarefa e "não entendi"', () => {
    expect(interpretar('  \n ', AGORA)).toEqual({ tarefas: [], naoEntendi: true });
  });
});

describe('duração vira estimativa de pomodoros (30 min = 1 foco + 1 pausa)', () => {
  it.each([
    ['estudar 2h', 4],
    ['estudar 1h30', 3],
    ['estudar 2h30min', 5],
    ['estudar 30min', 1],
    ['estudar 45 minutos', 2],
    ['estudar 10 min', 1], // nunca menos de 1
    ['estudar 1 hora', 2],
    ['estudar 3 horas', 6],
    ['estudar 1 hora e 30 minutos', 3],
    ['estudar meia hora', 1],
    ['estudar 1 hora e meia', 3],
  ])('%s -> %i pomodoros', (texto, estimativa) => {
    const t = ler(texto);
    expect(t.estimativa).toBe(estimativa);
    expect(t.titulo).toBe(texto); // a duração fica no título
    expect(t).toMatchObject({ prazoData: null, prazoHora: null });
    expect(t.marcas.map((m) => [t.linha.slice(m.inicio, m.fim), m.tipo])).toEqual([[texto.replace('estudar ', ''), 'duracao']]);
  });

  it('convive com data e hora', () => {
    expect(ler('estudar 2h amanhã')).toMatchObject({ titulo: 'estudar 2h', prazoData: '2026-08-12', estimativa: 4 });
    expect(ler('estudar 2h amanhã às 14h')).toMatchObject({ titulo: 'estudar 2h', prazoHora: '14:00', estimativa: 4 });
  });

  it('o tamanho do pomodoro vem de fora (foco + pausa dos ajustes)', () => {
    expect(interpretar('estudar 2h', AGORA, { minutosPorPomodoro: 25 }).tarefas[0].estimativa).toBe(5);
    expect(interpretar('estudar 2h', AGORA, { minutosPorPomodoro: 0 }).tarefas[0].estimativa).toBe(4); // inválido: padrão
  });

  it('com "às" ou a partir de 7h continua sendo horário', () => {
    expect(ler('acordar às 2h')).toMatchObject({ prazoHora: '02:00', estimativa: null });
    expect(ler('reunião 14h')).toMatchObject({ prazoHora: '14:00', estimativa: null });
    expect(ler('reunião 14 horas e 30 minutos')).toMatchObject({ prazoHora: '14:30', estimativa: null });
    expect(ler('reunião às 3 horas').prazoHora).toBe('03:00');
  });

  it('"daqui a 3 horas" não é duração nem é lido como data', () => {
    expect(ler('ligar daqui a 3 horas')).toMatchObject({ prazoData: null, estimativa: null });
  });

  it('número grande de horas não é nada', () => {
    expect(ler('revisar 45h de curso')).toMatchObject({ prazoData: null, estimativa: null });
  });
});

describe('ordinais: dia primeiro e enésimo dia da semana do mês', () => {
  it.each([
    ['prova 1º de março', '2027-03-01', 'prova'],
    ['prova 1° de março', '2027-03-01', 'prova'],
    ['prova primeiro de março', '2027-03-01', 'prova'],
    ['prova 2º de abril', '2027-04-02', 'prova'],
    ['pagar dia primeiro', '2026-09-01', 'pagar'],
    ['pagar dia 1º', '2026-09-01', 'pagar'],
  ])('%s', (texto, data, titulo) => {
    expect(ler(texto)).toMatchObject({ prazoData: data, titulo });
  });

  it.each([
    ['reunião primeira segunda do mês', { frequencia: 'nesimo', n: 1, dia: 1 }, '2026-09-07'],
    ['reunião toda primeira segunda do mês', { frequencia: 'nesimo', n: 1, dia: 1 }, '2026-09-07'],
    ['reunião segunda terça do mês', { frequencia: 'nesimo', n: 2, dia: 2 }, '2026-08-11'],
    ['reunião quarta quinta do mês', { frequencia: 'nesimo', n: 4, dia: 4 }, '2026-08-27'],
    ['reunião última sexta do mês', { frequencia: 'nesimo', n: -1, dia: 5 }, '2026-08-28'],
    ['reunião última sexta de cada mês', { frequencia: 'nesimo', n: -1, dia: 5 }, '2026-08-28'],
  ])('%s', (texto, recorrencia, primeiraData) => {
    const t = ler(texto);
    expect(t).toMatchObject({ recorrencia, prazoData: primeiraData, titulo: 'reunião' });
  });

  it('com hora', () => {
    expect(prazo('reunião toda última sexta do mês às 9h')).toBe('2026-08-28 09:00');
  });

  it('"segunda" sem "do mês" continua sendo dia da semana', () => {
    expect(ler('reunião segunda')).toMatchObject({ recorrencia: null, prazoData: '2026-08-17' });
  });
});

describe('casos herdados do parser antigo sem equivalente acima', () => {
  it('palavra colada em outra não é data ("amanhecer" não é "amanhã")', () => {
    expect(ler('vou amanhecer cedo')).toMatchObject({ prazoData: null, titulo: 'vou amanhecer cedo' });
  });

  it('mês por extenso inexistente não vira intervalo nem data', () => {
    expect(ler('de 10 a 15 de mêsinventado').prazoData).toBeNull();
  });

  it('espaços repetidos deixados pela remoção são colapsados', () => {
    expect(ler('reunião   20/07   às   14h').titulo).toBe('reunião');
  });
});

describe('posição da linha no texto digitado', () => {
  it('cada tarefa diz onde sua linha começa, para as marcas serem mapeadas no campo de texto', () => {
    const texto = '  a amanhã\n\n  b 14h';
    const { tarefas } = interpretar(texto, AGORA);
    expect(tarefas.map((t) => texto.slice(t.inicioNoTexto, t.inicioNoTexto + t.linha.length))).toEqual(['a amanhã', 'b 14h']);
    const m = tarefas[1].marcas[0];
    expect(texto.slice(tarefas[1].inicioNoTexto + m.inicio, tarefas[1].inicioNoTexto + m.fim)).toBe('14h');
  });
});

describe('marcas (trechos reconhecidos)', () => {
  it('apontam para o texto original, incluindo "às"', () => {
    const t = ler('reunião amanhã às 14h');
    expect(t.marcas.map((m) => [t.linha.slice(m.inicio, m.fim), m.tipo])).toEqual([
      ['amanhã', 'data'],
      ['às 14h', 'hora'],
    ]);
  });

  it('recorrência e data de intervalo', () => {
    const t = ler('aula toda terça e quinta');
    expect(t.marcas.map((m) => [t.linha.slice(m.inicio, m.fim), m.tipo])).toEqual([['toda terça e quinta', 'recorrencia']]);
  });
});

describe('robustez', () => {
  it.each([
    '', '   ', '\n\n', '😀😀 amanhã 😀', 'a'.repeat(5000), '99/99/9999', '0/0', '25h99', 'todo dia 99',
    'de a e', '\u0000', '///', ':::', '1h2h3h', 'dia dia dia', 'às às às', '- ', '1.', 'de 1 a',
    'amanhã '.repeat(200),
  ])('nunca lança erro: %j', (texto) => {
    expect(() => interpretar(texto, AGORA)).not.toThrow();
  });

  it('acento decomposto (a + til) dá o mesmo resultado que o composto', () => {
    const composto = ler('reunião amanhã às 14h');
    const decomposto = ler('reunião amãnhã às 14h');
    expect(decomposto).toMatchObject({ prazoData: composto.prazoData, prazoHora: composto.prazoHora });
    expect(decomposto.titulo.normalize('NFC')).toBe('reunião');
  });

  it('marcas sempre cabem na linha e não se sobrepõem', () => {
    for (const texto of ['reunião amanhã às 14h toda terça', 'de 10 a 15/08 às 9h', 'hoje à noite às 8']) {
      const t = ler(texto);
      t.marcas.forEach((m, i) => {
        expect(m.inicio).toBeGreaterThanOrEqual(0);
        expect(m.fim).toBeLessThanOrEqual(t.linha.length);
        if (i > 0) expect(m.inicio).toBeGreaterThanOrEqual(t.marcas[i - 1].fim);
      });
    }
  });
});
