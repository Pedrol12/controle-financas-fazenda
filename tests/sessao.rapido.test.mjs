// Sessão e cookie, direto nas funções do servidor: validade, troca de senha e Secure em https.
import test from "node:test";
import assert from "node:assert/strict";
import { cookieDeSessao, cookieDeSaida, sessaoValida } from "../functions/_lib/sessao.js";
import { assinar, sha256Hex } from "../functions/_lib/cripto.js";

const env = { SENHA_FAZENDA: "senha-de-teste", SESSION_KEY: "chave-de-teste" };
const pedido = (url, cookie) => new Request(url, cookie ? { headers: { Cookie: cookie.split(";")[0] } } : {});
const local = "http://127.0.0.1/api/conta/eu";

test("token vencido é recusado", async () => {
  const v = (await sha256Hex("senha|" + env.SENHA_FAZENDA + "|" + env.SESSION_KEY)).slice(0, 16);
  const com = async (ate) => sessaoValida(pedido(local, "fazenda_sessao=" + (await assinar(env, { ate, v }))), env);
  assert.equal(await com(Date.now() + 60000), true);
  assert.equal(await com(Date.now() - 1), false);
});

test("trocar a senha ou a chave derruba a sessão", async () => {
  const cookie = await cookieDeSessao(pedido(local), env);
  assert.equal(await sessaoValida(pedido(local, cookie), env), true);
  assert.equal(await sessaoValida(pedido(local, cookie), { ...env, SENHA_FAZENDA: "outra-senha" }), false);
  assert.equal(await sessaoValida(pedido(local, cookie), { ...env, SESSION_KEY: "outra-chave" }), false);
});

test("cookie tem Secure em https e não tem em http local", async () => {
  assert.match(await cookieDeSessao(pedido("https://exemplo.invalid/"), env), /; Secure$/);
  assert.match(cookieDeSaida(pedido("https://exemplo.invalid/")), /Max-Age=0; Secure$/);
  assert.doesNotMatch(await cookieDeSessao(pedido(local), env), /Secure/);
});
