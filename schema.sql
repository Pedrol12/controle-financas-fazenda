-- Esquema completo atual, só para consulta. O banco é criado pelas migrations/ (não aplique este arquivo).
-- Unidades: centavos, gramas e mililitros (inteiros).
-- categoria: tipo de custo (racao, adubo...) ou produto vendido (animal, ovos, leite; "venda" nas plantações).
CREATE TABLE lancamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL CHECK (tipo IN ('custo', 'venda')),
  area TEXT NOT NULL CHECK (area IN ('animal', 'plantacao', 'geral')),
  item TEXT NOT NULL,
  categoria TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  quantidade INTEGER,
  peso_g INTEGER,
  litros_ml INTEGER,
  combustivel TEXT,
  comentario TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL,
  criado_em INTEGER NOT NULL,
  cancelado_em INTEGER,
  chave_envio TEXT UNIQUE -- gerada pela tela: o mesmo envio repetido não grava duas vezes
);
CREATE INDEX lancamentos_data ON lancamentos (data);
CREATE INDEX lancamentos_area_item ON lancamentos (area, item);

CREATE TABLE contagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal TEXT NOT NULL,
  quantidade INTEGER NOT NULL CHECK (quantidade >= 0),
  data TEXT NOT NULL,
  criado_em INTEGER NOT NULL
);
CREATE INDEX contagens_animal ON contagens (animal, data);

CREATE TABLE caseiro_valores (
  a_partir_mes TEXT PRIMARY KEY,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0),
  escolhido INTEGER NOT NULL DEFAULT 0 -- 1 quando o valor foi definido na tela (mesmo que seja zero)
);
-- Começa zerado, a partir do mês da instalação (Brasília = UTC-3, sem horário de verão).
INSERT INTO caseiro_valores (a_partir_mes, valor_centavos) VALUES (strftime('%Y-%m', 'now', '-3 hours'), 0);

-- Tentativas de login (guarda só o hash do IP).
CREATE TABLE tentativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chave TEXT NOT NULL,
  criado_em INTEGER NOT NULL
);
CREATE INDEX tentativas_chave ON tentativas (chave, criado_em);
