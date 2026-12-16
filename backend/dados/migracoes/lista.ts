export interface Migracao {
  versao: number;
  descricao: string;
  sql: string;
}

// Regra de ouro: migração já publicada nunca é editada, só se acrescenta uma nova.
export const migracoes: Migracao[] = [
  {
    versao: 1,
    descricao: 'tarefas, sessões e preferências',
    sql: `
      CREATE TABLE tarefas (
        id INTEGER PRIMARY KEY,
        titulo TEXT NOT NULL,
        prazo_data TEXT,
        prazo_hora TEXT,
        recorrencia TEXT,
        estimativa INTEGER NOT NULL DEFAULT 1 CHECK (estimativa >= 0),
        concluida_em TEXT,
        criada_em TEXT NOT NULL,
        excluida_em TEXT,
        origem_id INTEGER REFERENCES tarefas(id),
        CHECK (prazo_hora IS NULL OR prazo_data IS NOT NULL)
      );
      -- Uma ocorrência só nasce uma vez de cada origem (reabrir não duplica).
      CREATE UNIQUE INDEX ux_tarefas_origem ON tarefas(origem_id)
        WHERE origem_id IS NOT NULL AND excluida_em IS NULL;

      CREATE TABLE sessoes (
        id INTEGER PRIMARY KEY,
        tarefa_id INTEGER NOT NULL REFERENCES tarefas(id),
        fase TEXT NOT NULL CHECK (fase IN ('foco', 'pausa_curta', 'pausa_longa')),
        estado TEXT NOT NULL
          CHECK (estado IN ('ativa', 'completa', 'interrompida', 'descartada')),
        inicio TEXT NOT NULL,
        fim TEXT,
        duracao_planejada_seg INTEGER NOT NULL CHECK (duracao_planejada_seg > 0),
        pausado_seg INTEGER NOT NULL DEFAULT 0,
        pausado_desde TEXT,
        focado_seg INTEGER,
        CHECK ((estado = 'ativa') = (fim IS NULL)),
        CHECK (pausado_desde IS NULL OR fim IS NULL),
        CHECK ((focado_seg IS NULL) = (fim IS NULL))
      );
      -- UNIQUE trata NULL como distinto, então indexar "fim IS NULL" não bloquearia.
      -- 'ativa' é constante nas linhas abertas, e o CHECK acima a liga a fim vazio.
      CREATE UNIQUE INDEX ux_sessoes_ativa ON sessoes(estado) WHERE estado = 'ativa';
      CREATE INDEX ix_sessoes_tarefa ON sessoes(tarefa_id);
      CREATE INDEX ix_sessoes_inicio ON sessoes(inicio);

      CREATE TABLE preferencias (
        chave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
      );
    `,
  },
  {
    versao: 2,
    descricao: 'estimativa original das tarefas',
    // Editar a estimativa depois de começar faria o app contar o estouro como acerto.
    // O gatilho fixa o valor no primeiro foco; lembrete (0) não tem o que comparar.
    // Tarefas que já tinham foco recebem a estimativa atual, a melhor que restou.
    sql: `
      ALTER TABLE tarefas ADD COLUMN estimativa_inicial INTEGER;

      UPDATE tarefas SET estimativa_inicial = estimativa
        WHERE estimativa > 0 AND id IN (SELECT tarefa_id FROM sessoes WHERE fase = 'foco');

      CREATE TRIGGER tg_sessoes_estimativa_inicial AFTER INSERT ON sessoes WHEN NEW.fase = 'foco'
      BEGIN
        UPDATE tarefas SET estimativa_inicial = estimativa
          WHERE id = NEW.tarefa_id AND estimativa_inicial IS NULL AND estimativa > 0;
      END;
    `,
  },
];
