// Lançamentos, vendas de ovos e leite, cancelamento, faturamento, relatórios e validações.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { iniciarServidor } from "./helpers/servidor.mjs";
import { entrar } from "./helpers/cliente.mjs";
import { hojeBrasil, somarDias } from "../functions/_lib/tempo.js";
import { paraInteiro } from "../public/js/numeros.js";

let srv, c;
before(async () => { srv = await iniciarServidor(); c = await entrar(srv); });
after(async () => { await srv?.parar(); });

const custo = (area, item, categoria, valor_centavos, data, extra = {}) => ({ tipo: "custo", area, item, categoria, valor_centavos, data, ...extra });
const venda = (area, item, valor_centavos, data, extra = {}) => ({ tipo: "venda", area, item, valor_centavos, data, ...extra });
const porcos = (data, quantidade = 10, valor = 1000000) => venda("animal", "porco", valor, data, { categoria: "animal", quantidade, peso_g: 950500 });
const comChave = (corpo) => ({ chave_envio: randomUUID(), ...corpo });
async function lancar(corpo) {
  const r = await c.post("/api/lancamentos", comChave(corpo));
  assert.equal(r.status, 201, JSON.stringify(corpo) + " " + JSON.stringify(r.json));
  return r.json.id;
}
const faturamento = async (mes) => (await c.get("/api/faturamento?mes=" + mes)).json;
const relatorio = async (periodo, ref, filtro = "tudo") => (await c.get("/api/relatorios?periodo=" + periodo + "&ref=" + ref + "&filtro=" + filtro)).json;
const lista = async (area, item) => (await c.get("/api/lancamentos?area=" + area + "&item=" + item)).json;

test("faturamento e relatórios: cada filtro, soma das partes igual ao total", async () => {
  await lancar(custo("animal", "porco", "racao", 50000, "2025-03-03"));
  await lancar(custo("animal", "vaca", "remedio", 1999, "2025-03-04"));
  await lancar(custo("animal", "porco", "outro", 500, "2025-03-05", { comentario: "cerca" }));
  await lancar(custo("plantacao", "milho", "adubo", 30000, "2025-03-06"));
  await lancar(venda("plantacao", "tomate", 123456, "2025-03-07", { peso_g: 1500 }));
  await lancar(venda("plantacao", "milho", 1000, "2025-03-07"));
  await lancar(custo("geral", "combustivel", "combustivel", 30000, "2025-03-08", { combustivel: "diesel", litros_ml: 50000 }));
  await lancar(custo("geral", "remedio", "remedio", 2500, "2025-03-09"));
  await lancar(custo("geral", "outro", "outro", 700, "2025-03-10", { comentario: "ferramenta" }));
  await lancar(porcos("2025-03-10"));
  await lancar(custo("animal", "porco", "racao", 100, "2025-02-20"));

  const mes = await faturamento("2025-03");
  const gastos = 50000 + 1999 + 500 + 30000 + 30000 + 2500 + 700;
  assert.equal(mes.vendas_centavos, 1000000 + 123456 + 1000);
  assert.equal(mes.gastos_centavos, gastos);
  assert.equal(mes.situacao, "lucro");
  assert.equal(mes.partes.length, 5 + 4 + 4);
  for (const campo of ["vendas_centavos", "gastos_centavos"]) assert.equal(mes.partes.reduce((s, p) => s + p[campo], 0), mes[campo], campo);

  let vendas = 0, soma = 0;
  for (const p of mes.partes) {
    const r = await relatorio("mes", "2025-03-15", p.area + ":" + p.item);
    assert.deepEqual([r.vendas_centavos, r.gastos_centavos], [p.vendas_centavos, p.gastos_centavos], p.area + ":" + p.item);
    assert.ok(r.lancamentos.every((l) => l.area === p.area && l.item === p.item));
    vendas += r.vendas_centavos; soma += r.gastos_centavos;
  }
  const tudo = await relatorio("mes", "2025-03-15");
  assert.deepEqual([vendas, soma], [tudo.vendas_centavos, tudo.gastos_centavos]);
  assert.equal(tudo.gastos_por_tipo.reduce((s, t) => s + t.valor_centavos, 0), tudo.gastos_centavos);
  assert.equal(tudo.vendas_por_tipo.reduce((s, t) => s + t.valor_centavos, 0), tudo.vendas_centavos);

  assert.equal((await relatorio("semana", "2025-03-05")).gastos_centavos, 50000 + 1999 + 500 + 30000 + 30000 + 2500); // 3 a 9 de março
  assert.equal((await relatorio("trimestre", "2025-03-15")).gastos_centavos, gastos + 100);
  assert.equal((await relatorio("mes", "2025-03-15", "geral:combustivel")).lancamentos[0].preco_litro_centavos, 600);
  assert.equal((await faturamento("2025-02")).situacao, "falta");
  assert.equal((await faturamento("2024-06")).situacao, "empate");
});

test("cancelado sai das contas e continua guardado", async () => {
  const id = await lancar(custo("animal", "cavalo", "racao", 4000, "2025-04-01"));
  assert.equal((await faturamento("2025-04")).gastos_centavos, 4000);
  assert.equal((await c.post("/api/lancamentos/cancelar", { id })).status, 200);
  assert.equal((await faturamento("2025-04")).gastos_centavos, 0);
  assert.equal((await relatorio("mes", "2025-04-01")).lancamentos.length, 0);
  assert.equal((await lista("animal", "cavalo")).lancamentos.length, 0);
  assert.equal(srv.sql("SELECT COUNT(*) AS n FROM lancamentos WHERE id = ? AND cancelado_em IS NOT NULL", id)[0].n, 1);
  assert.equal((await c.post("/api/lancamentos/cancelar", { id })).status, 404);
  assert.equal((await c.post("/api/lancamentos/cancelar", { id: "1" })).json.error, "id_invalido");
});

test("ovos e leite somam no faturamento e não mudam a quantidade de animais", async () => {
  const hoje = hojeBrasil();
  assert.equal((await lista("animal", "galinha")).rebanho.informada, false);
  for (const animal of ["galinha", "vaca"]) assert.equal((await c.post("/api/contagens", { animal, quantidade: 30, data: hoje })).status, 201);
  await lancar(venda("animal", "galinha", 9000, "2025-05-02", { categoria: "ovos", quantidade: 120 }));
  await lancar(venda("animal", "codorna", 1500, "2025-05-02", { categoria: "ovos", quantidade: 60 }));
  await lancar(venda("animal", "vaca", 25000, "2025-05-02", { categoria: "leite", litros_ml: 100000 }));
  await lancar(venda("animal", "galinha", 800, hoje, { categoria: "ovos", quantidade: 12 }));
  await lancar(venda("animal", "vaca", 800, hoje, { categoria: "leite", litros_ml: 5000 }));
  assert.equal((await lista("animal", "galinha")).rebanho.quantidade, 30);
  assert.equal((await lista("animal", "vaca")).rebanho.quantidade, 30);
  await lancar(venda("animal", "galinha", 5000, hoje, { categoria: "animal", quantidade: 4, peso_g: 8000 }));
  assert.equal((await lista("animal", "galinha")).rebanho.quantidade, 26);

  const mes = await faturamento("2025-05");
  assert.equal(mes.vendas_centavos, 9000 + 1500 + 25000);
  assert.deepEqual(mes.partes.find((p) => p.item === "vaca").vendas_por_tipo, [{ nome: "Venda de leite", valor_centavos: 25000 }]);
  assert.deepEqual((await relatorio("mes", "2025-05-02", "animal:galinha")).vendas_por_tipo, [{ nome: "Venda de ovos", valor_centavos: 9000 }]);
});

test("dinheiro digitado 19,99 e 1.234,56 chega exato ao total", async () => {
  await lancar(custo("plantacao", "pimenta", "adubo", paraInteiro("19,99", 2), "2025-06-01"));
  await lancar(custo("plantacao", "pimenta", "adubo", paraInteiro("1.234,56", 2), "2025-06-01"));
  assert.equal((await faturamento("2025-06")).gastos_centavos, 1999 + 123456);
});

test("validações: nada errado é gravado", async () => {
  const bom = custo("animal", "porco", "racao", 100, "2025-07-01");
  const casos = [
    [{ ...bom, tipo: "x" }, "tipo_invalido"], [{ ...bom, area: "__proto__" }, "area_invalida"], [{ ...bom, item: "boi" }, "item_invalido"],
    [{ ...bom, categoria: "adubo" }, "categoria_invalida"], [{ ...bom, valor_centavos: 0 }, "valor_invalido"], [{ ...bom, valor_centavos: -5 }, "valor_invalido"],
    [{ ...bom, valor_centavos: 10.5 }, "valor_invalido"], [{ ...bom, valor_centavos: "100" }, "valor_invalido"], [{ ...bom, data: "2025-02-30" }, "data_invalida"],
    [{ ...bom, data: somarDias(hojeBrasil(), 1) }, "data_futura"], [{ ...bom, categoria: "outro" }, "comentario_obrigatorio"],
    [{ ...bom, categoria: "outro", comentario: "   " }, "comentario_obrigatorio"], [{ ...bom, comentario: "a".repeat(201) }, "comentario_longo"], [{ ...bom, comentario: 5 }, "comentario_invalido"],
    [{ ...porcos("2025-07-01"), quantidade: 1.5 }, "quantidade_invalida"], [{ ...porcos("2025-07-01"), peso_g: undefined }, "peso_invalido"],
    [venda("animal", "porco", 100, "2025-07-01", { categoria: "ovos", quantidade: 1 }), "produto_invalido"],
    [venda("animal", "cavalo", 100, "2025-07-01", { categoria: "leite", litros_ml: 1 }), "produto_invalido"],
    [venda("animal", "vaca", 100, "2025-07-01", { categoria: "ovos", quantidade: 1 }), "produto_invalido"],
    [venda("animal", "galinha", 100, "2025-07-01", { categoria: "leite", litros_ml: 1 }), "produto_invalido"],
    [venda("animal", "vaca", 100, "2025-07-01", { categoria: "leite" }), "litros_invalidos"],
    [venda("animal", "codorna", 100, "2025-07-01", { categoria: "ovos" }), "quantidade_invalida"],
    [venda("geral", "outro", 100, "2025-07-01"), "categoria_invalida"],
    [venda("plantacao", "milho", 100, "2025-07-01", { peso_g: 0 }), "peso_invalido"],
    [custo("geral", "combustivel", "combustivel", 100, "2025-07-01", { combustivel: "querosene", litros_ml: 1 }), "combustivel_invalido"],
    [custo("geral", "combustivel", "combustivel", 100, "2025-07-01", { combustivel: "diesel" }), "litros_invalidos"],
  ];
  for (const [corpo, erro] of casos) {
    const r = await c.post("/api/lancamentos", comChave(corpo));
    assert.deepEqual([r.status, r.json.error], [400, erro], JSON.stringify(corpo));
  }
  assert.equal((await faturamento("2025-07")).gastos_centavos + (await faturamento("2025-07")).vendas_centavos, 0);
  assert.equal((await c.post("/api/lancamentos", "{isso")).json.error, "json_invalido");
  assert.equal((await c.post("/api/contagens", { animal: "porco", quantidade: -1, data: "2025-07-01" })).json.error, "quantidade_invalida");
  assert.equal((await c.get("/api/relatorios?filtro=animal:boi")).json.error, "filtro_invalido");
  assert.equal((await c.get("/api/relatorios?periodo=ano")).json.error, "periodo_invalido");
  assert.equal((await c.get("/api/faturamento?mes=2025-13")).json.error, "mes_invalido");
});

test("venda-de-animais-cancelada devolve a quantidade", async () => {
  const hoje = hojeBrasil();
  await c.post("/api/contagens", { animal: "porco", quantidade: 40, data: hoje });
  const id = await lancar(porcos(hoje, 7));
  assert.equal((await lista("animal", "porco")).rebanho.quantidade, 33);
  await c.post("/api/lancamentos/cancelar", { id });
  assert.equal((await lista("animal", "porco")).rebanho.quantidade, 40);
});

test("lancamento-duplicado-com-sinal-fraco: a mesma chave grava uma linha só, inclusive em paralelo", async () => {
  const contar = (chave) => srv.sql("SELECT COUNT(*) AS n FROM lancamentos WHERE chave_envio = ?", chave)[0].n;
  const corpo = comChave(custo("animal", "codorna", "racao", 1234, "2025-08-01"));
  const primeiro = await c.post("/api/lancamentos", corpo);
  const segundo = await c.post("/api/lancamentos", corpo);
  assert.deepEqual([primeiro.status, segundo.status], [201, 200]);
  assert.deepEqual(segundo.json, primeiro.json);
  assert.equal(segundo.json.lancamento.valor_centavos, 1234);
  assert.equal(contar(corpo.chave_envio), 1);

  const outro = comChave(custo("animal", "codorna", "racao", 1000, "2025-08-01"));
  const juntos = await Promise.all(Array.from({ length: 8 }, () => c.post("/api/lancamentos", outro)));
  assert.equal(juntos.filter((r) => r.status === 201).length, 1);
  assert.equal(new Set(juntos.map((r) => r.json.id)).size, 1);
  assert.equal(contar(outro.chave_envio), 1);
  assert.equal((await faturamento("2025-08")).gastos_centavos, 2234);
});

test("envio-repetido-de-lancamento-cancelado-dizia-salvo: devolve 409 e fica fora das contas", async () => {
  const corpo = comChave(custo("animal", "codorna", "racao", 500, "2025-10-01"));
  const { id } = (await c.post("/api/lancamentos", corpo)).json;
  assert.equal((await c.post("/api/lancamentos/cancelar", { id })).status, 200);
  const repetido = await c.post("/api/lancamentos", corpo);
  assert.deepEqual([repetido.status, repetido.json.error], [409, "envio_cancelado"]);
  assert.equal((await faturamento("2025-10")).gastos_centavos, 0);
});

test("chave de envio é obrigatória e tem formato de UUID", async () => {
  const corpo = custo("animal", "codorna", "racao", 1, "2025-09-01");
  for (const chave_envio of [undefined, "", "abc", 5, randomUUID().toUpperCase(), randomUUID() + "x"])
    assert.equal((await c.post("/api/lancamentos", { ...corpo, chave_envio })).json.error, "chave_invalida", String(chave_envio));
  assert.equal((await faturamento("2025-09")).gastos_centavos, 0);
});
