// Login, sessão, limite de tentativas, caseiro pela API e falha fechada sem senha.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { iniciarServidor, SENHA } from "./helpers/servidor.mjs";
import { Cliente, entrar } from "./helpers/cliente.mjs";
import { sqlDoCaseiroInicial } from "../scripts/caseiro-inicial.mjs";
import { hojeBrasil, somarMeses } from "../functions/_lib/tempo.js";

let srv, semSenha;
before(async () => { [srv, semSenha] = await Promise.all([iniciarServidor(), iniciarServidor({ vars: { SENHA_FAZENDA: null } })]); });
after(async () => { await srv?.parar(); await semSenha?.parar(); });

const mesAtual = () => hojeBrasil().slice(0, 7);

test("API sem login responde 401 em todas as rotas", async () => {
  const c = new Cliente(srv.url);
  for (const caminho of ["/api/conta/eu", "/api/faturamento", "/api/relatorios", "/api/caseiro", "/api/lancamentos?area=animal&item=porco", "/api/nao-existe"])
    assert.equal((await c.get(caminho)).status, 401, caminho);
  for (const caminho of ["/api/lancamentos", "/api/lancamentos/cancelar", "/api/contagens", "/api/caseiro"])
    assert.equal((await c.post(caminho, {})).status, 401, caminho);
  c.cookie = "fazenda_sessao=abc.def";
  assert.equal((await c.get("/api/conta/eu")).status, 401);
});

test("login: cookie HttpOnly e SameSite=Strict; outro site é recusado", async () => {
  const c = new Cliente(srv.url, "198.51.100.1");
  const r = await c.post("/api/conta/entrar", { senha: SENHA });
  assert.equal(r.status, 200);
  assert.match(r.setCookie, /HttpOnly/);
  assert.match(r.setCookie, /SameSite=Strict/);
  assert.equal((await c.get("/api/conta/eu")).status, 200);
  assert.equal((await c.post("/api/contagens", {}, { Origin: "https://outro.exemplo" })).status, 403);
});

test("login: depois de 5 senhas erradas trava aquele IP, inclusive com a senha certa", async () => {
  const c = new Cliente(srv.url, "198.51.100.9");
  for (let i = 0; i < 5; i++) assert.equal((await c.post("/api/conta/entrar", { senha: "errada" })).status, 401);
  assert.equal((await c.post("/api/conta/entrar", { senha: SENHA })).status, 429);
  assert.equal((await new Cliente(srv.url, "198.51.100.10").post("/api/conta/entrar", { senha: SENHA })).status, 200);
});

test("login sem SENHA_FAZENDA configurada falha fechado", async () => {
  const c = new Cliente(semSenha.url);
  for (const senha of ["", "undefined", SENHA]) assert.equal((await c.post("/api/conta/entrar", { senha })).status, 503);
  assert.equal((await c.get("/api/conta/eu")).status, 401);
});

test("caseiro nasce zerado no mês atual; o valor inicial não sobrescreve um valor já mudado", async () => {
  assert.deepEqual(srv.sql("SELECT a_partir_mes, valor_centavos FROM caseiro_valores"), [{ a_partir_mes: mesAtual(), valor_centavos: 0 }]);
  const inicial = sqlDoCaseiroInicial("CASEIRO_INICIAL_CENTAVOS=310000");
  srv.sql(inicial);
  assert.equal(srv.sql("SELECT valor_centavos AS v FROM caseiro_valores")[0].v, 310000);
  const c = await entrar(srv);
  assert.equal((await c.post("/api/caseiro", { mes: mesAtual(), valor_centavos: 320000 })).status, 201);
  srv.sql(inicial);
  assert.equal((await c.get("/api/caseiro")).json.atual_centavos, 320000);
});

test("caseiro pela API: vale a partir do mês escolhido; valida mês e valor", async () => {
  const c = await entrar(srv);
  srv.sql("DELETE FROM caseiro_valores");
  srv.sql("INSERT INTO caseiro_valores (a_partir_mes, valor_centavos) VALUES ('2025-01', 310000)");
  assert.equal((await c.post("/api/caseiro", { mes: "2025-06", valor_centavos: 400000 })).status, 201);
  const gasto = async (mes) => (await c.get("/api/faturamento?mes=" + mes)).json.gastos_centavos;
  assert.equal(await gasto("2025-05"), 310000);
  assert.equal(await gasto("2025-06"), 400000);
  assert.equal(await gasto(somarMeses(mesAtual(), 1)), 0);
  const semana = (await c.get("/api/relatorios?periodo=semana&ref=2025-04-02&filtro=geral:caseiro")).json;
  assert.equal(semana.gastos_centavos, 72000);
  const tres = (await c.get("/api/relatorios?periodo=trimestre&ref=2025-07-15")).json;
  assert.equal(tres.gastos_centavos, 310000 + 400000 + 400000);
  for (const [corpo, erro] of [[{ mes: "2024-12", valor_centavos: 1 }, "mes_invalido"], [{ mes: "2025-13", valor_centavos: 1 }, "mes_invalido"], [{ mes: "2025-02", valor_centavos: -1 }, "valor_caseiro_invalido"], [{ mes: "2025-02", valor_centavos: 1.5 }, "valor_caseiro_invalido"]])
    assert.equal((await c.post("/api/caseiro", corpo)).json.error, erro, JSON.stringify(corpo));
});

test("caseiro-zero-era-recusado: zero vale a partir do mês escolhido", async () => {
  const c = await entrar(srv);
  srv.sql("DELETE FROM caseiro_valores");
  srv.sql("INSERT INTO caseiro_valores (a_partir_mes, valor_centavos) VALUES ('2025-01', 310000)");
  assert.equal((await c.post("/api/caseiro", { mes: "2025-03", valor_centavos: 0 })).status, 201);
  const gasto = async (mes) => (await c.get("/api/faturamento?mes=" + mes)).json.gastos_centavos;
  assert.deepEqual([await gasto("2025-02"), await gasto("2025-03"), await gasto("2025-04")], [310000, 0, 0]);
});

test("caseiro-inicial-sobrescrevia-zero-escolhido: o script não troca um zero definido na tela", async () => {
  const c = await entrar(srv);
  srv.sql("DELETE FROM caseiro_valores");
  srv.sql("INSERT INTO caseiro_valores (a_partir_mes, valor_centavos) VALUES (?, 0)", mesAtual());
  assert.equal((await c.post("/api/caseiro", { mes: mesAtual(), valor_centavos: 0 })).status, 201);
  srv.sql(sqlDoCaseiroInicial("CASEIRO_INICIAL_CENTAVOS=310000"));
  assert.equal((await c.get("/api/caseiro")).json.atual_centavos, 0);
});

test("sair: apaga o cookie e o aparelho precisa entrar de novo", async () => {
  const c = await entrar(srv);
  const r = await c.post("/api/conta/sair");
  assert.equal(r.status, 200);
  assert.match(r.setCookie, /^fazenda_sessao=;.*Max-Age=0/);
  assert.equal((await c.get("/api/conta/eu")).status, 401);
});

test("login-em-paralelo não passa de 5 tentativas", async () => {
  const c = new Cliente(srv.url, "198.51.100.77");
  const respostas = await Promise.all(Array.from({ length: 20 }, () => c.post("/api/conta/entrar", { senha: "errada" })));
  const codigos = respostas.map((r) => r.status);
  assert.equal(codigos.filter((x) => x === 401).length, 5);
  assert.equal(codigos.filter((x) => x === 429).length, 15);
});
