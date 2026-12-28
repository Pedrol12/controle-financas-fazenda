// Sessão da senha única: cookie assinado, HttpOnly, SameSite=Strict, válido por 30 dias. Trocar a senha derruba as sessões.
import { assinar, verificar, sha256Hex, iguais } from "./cripto.js";

const COOKIE = "fazenda_sessao";
const DURACAO_SEG = 30 * 24 * 60 * 60;

export const loginConfigurado = (env) => Boolean(env.SENHA_FAZENDA && env.SESSION_KEY);
const versaoDaSenha = async (env) => (await sha256Hex("senha|" + env.SENHA_FAZENDA + "|" + env.SESSION_KEY)).slice(0, 16);

export async function senhaConfere(env, senha) {
  return iguais(await sha256Hex(senha), await sha256Hex(String(env.SENHA_FAZENDA)));
}
function montar(request, valor, maxAgeSeg) {
  const seguro = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return COOKIE + "=" + valor + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + maxAgeSeg + seguro;
}
export async function cookieDeSessao(request, env) {
  const token = await assinar(env, { ate: Date.now() + DURACAO_SEG * 1000, v: await versaoDaSenha(env) });
  return montar(request, token, DURACAO_SEG);
}
export const cookieDeSaida = (request) => montar(request, "", 0);
export async function sessaoValida(request, env) {
  if (!loginConfigurado(env)) return false;
  const par = (request.headers.get("Cookie") || "").split(";").map((p) => p.trim()).find((p) => p.startsWith(COOKIE + "="));
  const t = par ? await verificar(env, par.slice(COOKIE.length + 1)) : null;
  return Boolean(t && t.ate > Date.now() && t.v === (await versaoDaSenha(env)));
}
