// Regras puras: caseiro, quantidade atual, resultado, períodos, digitação de números e arquivos do banco.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RAIZ } from "./helpers/servidor.mjs";
import { caseiroNoIntervalo, valorDoMes } from "../functions/_lib/caseiro.js";
import { quantidadeAtual } from "../functions/_lib/quantidade.js";
import { resumir } from "../functions/_lib/totais.js";
import { periodoDe } from "../functions/_lib/periodos.js";
import { hojeBrasil } from "../functions/_lib/tempo.js";
import { paraInteiro } from "../public/js/numeros.js";
import { controleDeEnvio } from "../public/js/chave-envio.js";
import { sqlDoCaseiroInicial } from "../scripts/caseiro-inicial.mjs";

const valores = [{ a_partir_mes: "2025-01", valor_centavos: 310000 }];
const no = (v, de, ate, atual = "2026-12") => caseiroNoIntervalo(v, de, ate, atual);

test("chave de envio: repete com o mesmo conteúdo, muda se o conteúdo mudar ou depois de salvar", () => {
  const envio = controleDeEnvio();
  const primeira = envio.chavePara({ valor: 100 });
  assert.equal(envio.chavePara({ valor: 100 }), primeira);
  const corrigida = envio.chavePara({ valor: 200 });
  assert.notEqual(corrigida, primeira);
  envio.concluir();
  assert.notEqual(envio.chavePara({ valor: 200 }), corrigida);
});

test("caseiro no mês: valor inteiro, em mês de 28, 30 e 31 dias", () => {
  for (const [de, ate] of [["2025-02-01", "2025-02-28"], ["2025-04-01", "2025-04-30"], ["2025-03-01", "2025-03-31"]]) assert.equal(no(valores, de, ate), 310000);
});
test("caseiro em semana que cruza dois meses: conta por dia", () => {
  assert.equal(no(valores, "2025-03-31", "2025-04-06"), 10000 + 62000);
});
test("caseiro: arredonda só no fim", () => {
  const v = [{ a_partir_mes: "2025-01", valor_centavos: 100 }];
  assert.equal(no(v, "2025-03-01", "2025-03-07"), 23); // 7 x 100/31 = 22,58
});
test("caseiro em 3 meses: soma os três meses inteiros", () => {
  assert.equal(no(valores, "2025-02-01", "2025-04-30"), 930000);
});
test("caseiro: mudar o valor não mexe nos meses anteriores", () => {
  const v = [...valores, { a_partir_mes: "2025-06", valor_centavos: 400000 }];
  assert.equal(valorDoMes(v, "2025-05", "2026-12"), 310000);
  assert.equal(valorDoMes(v, "2025-06", "2026-12"), 400000);
  assert.equal(no(v, "2025-04-01", "2025-06-30"), 310000 * 2 + 400000);
});
test("caseiro: antes do primeiro valor e em mês futuro não conta", () => {
  assert.equal(no(valores, "2024-12-01", "2024-12-31"), 0);
  assert.equal(no(valores, "2025-04-01", "2025-04-30", "2025-03"), 0);
  assert.equal(no(valores, "2025-03-31", "2025-04-06", "2025-03"), 10000);
});

const contagem = (quantidade, data, criado_em, id = criado_em) => ({ id, quantidade, data, criado_em });
const venda = (quantidade, data, criado_em) => ({ quantidade, data, criado_em });

test("quantidade atual: sem contagem é não informada", () => {
  assert.equal(quantidadeAtual([], [venda(2, "2025-05-01", 1)]).informada, false);
});
test("quantidade atual: venda em data posterior desconta, anterior não", () => {
  const c = [contagem(20, "2025-05-10", 100)];
  assert.equal(quantidadeAtual(c, [venda(5, "2025-05-11", 50)]).quantidade, 15);
  assert.equal(quantidadeAtual(c, [venda(5, "2025-05-09", 200)]).quantidade, 20);
});
test("quantidade atual: na mesma data só desconta se lançada depois", () => {
  const c = [contagem(20, "2025-05-10", 100)];
  assert.equal(quantidadeAtual(c, [venda(5, "2025-05-10", 99)]).quantidade, 20);
  assert.equal(quantidadeAtual(c, [venda(5, "2025-05-10", 101)]).quantidade, 15);
});
test("quantidade atual: vale a última contagem", () => {
  const c = [contagem(20, "2025-05-10", 100), contagem(30, "2025-05-12", 200), contagem(99, "2025-05-01", 300)];
  assert.deepEqual(quantidadeAtual(c, [venda(3, "2025-05-13", 400)]), { informada: true, quantidade: 27, contada_em: "2025-05-12", recontar: false });
});
test("quantidade atual: vendeu tudo mostra 0; vendeu mais pede nova contagem", () => {
  const c = [contagem(5, "2025-05-10", 100)];
  assert.deepEqual([quantidadeAtual(c, [venda(5, "2025-05-11", 1)]).quantidade, quantidadeAtual(c, [venda(5, "2025-05-11", 1)]).recontar], [0, false]);
  assert.deepEqual([quantidadeAtual(c, [venda(8, "2025-05-11", 1)]).quantidade, quantidadeAtual(c, [venda(8, "2025-05-11", 1)]).recontar], [0, true]);
});

test("resultado: falta, empate e lucro", () => {
  const l = (tipo, valor_centavos) => ({ tipo, valor_centavos });
  assert.deepEqual(resumir([l("venda", 100), l("custo", 80)], 50), { vendas_centavos: 100, gastos_centavos: 130, resultado_centavos: -30, situacao: "falta" });
  assert.equal(resumir([l("venda", 130), l("custo", 80)], 50).situacao, "empate");
  assert.equal(resumir([l("venda", 200)], 50).situacao, "lucro");
  assert.equal(resumir([], 0).situacao, "empate");
});

test("períodos: semana de segunda a domingo, mês e 3 meses", () => {
  assert.deepEqual(periodoDe("semana", "2025-04-06", "2026-01-01"), { de: "2025-03-31", ate: "2025-04-06", anterior: "2025-03-24", proximo: "2025-04-07" });
  assert.deepEqual(periodoDe("mes", "2024-02-15", "2026-01-01"), { de: "2024-02-01", ate: "2024-02-29", anterior: "2024-01-01", proximo: "2024-03-01" });
  assert.deepEqual(periodoDe("trimestre", "2025-02-10", "2026-01-01"), { de: "2024-12-01", ate: "2025-02-28", anterior: "2024-11-01", proximo: "2025-05-01" });
  assert.equal(periodoDe("mes", "2025-05-10", "2025-05-20").proximo, null);
});

test("digitação brasileira vira inteiro exato", () => {
  assert.equal(paraInteiro("19,99", 2), 1999);
  assert.equal(paraInteiro("1.234,56", 2), 123456);
  assert.equal(paraInteiro("R$ 0,07", 2), 7);
  assert.equal(paraInteiro("1234", 2), 123400);
  assert.equal(paraInteiro("950,5", 3), 950500);
  assert.equal(paraInteiro("1.000", 0), 1000);
  for (const ruim of ["19.99", "1,234.56", "-5", "abc", "", "1,999", "1.23,00"]) assert.equal(paraInteiro(ruim, 2), null, ruim);
});

test("caseiro inicial do .dev.vars: só monta SQL com valor preenchido", () => {
  for (const texto of ["", "CASEIRO_INICIAL_CENTAVOS=\n", "CASEIRO_INICIAL_CENTAVOS=0", "CASEIRO_INICIAL_CENTAVOS=10;DROP", "CASEIRO_INICIAL_CENTAVOS=31,00"]) assert.equal(sqlDoCaseiroInicial(texto), null, texto);
  assert.match(sqlDoCaseiroInicial("SENHA_FAZENDA=x\r\nCASEIRO_INICIAL_CENTAVOS=310000\r\n"), /valor_centavos = 310000 WHERE valor_centavos = 0 AND/);
});

test("schema.sql tem as mesmas tabelas e índices das migrações", () => {
  const limpo = (t) => t.split(/\r?\n/).filter((l) => !l.startsWith("--")).join("\n").trim();
  const ler = (...p) => readFileSync(join(RAIZ, ...p), "utf8");
  assert.equal(limpo(ler("schema.sql")), limpo(ler("migrations", "0001_inicial.sql")));
});

test("hoje segue São Paulo: 02:59 UTC ainda é o dia anterior", () => {
  assert.equal(hojeBrasil(Date.UTC(2026, 0, 1, 2, 59)), "2025-12-31");
  assert.equal(hojeBrasil(Date.UTC(2026, 0, 1, 3, 0)), "2026-01-01");
});
