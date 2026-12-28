// POST /api/conta/entrar { senha }: única rota sem sessão. Sem SENHA_FAZENDA ou SESSION_KEY ninguém entra.
import { json, erro, lerJson } from "../../_lib/resposta.js";
import { loginConfigurado, senhaConfere, cookieDeSessao } from "../../_lib/sessao.js";
import { reservarTentativa, liberarTentativa } from "../../_lib/limites.js";

export async function onRequestPost({ request, env }) {
  if (!loginConfigurado(env)) return erro(503, "login_indisponivel");
  const l = await lerJson(request);
  if (l.negado) return l.negado;
  const { senha } = l.corpo;
  if (typeof senha !== "string" || !senha || senha.length > 200) return erro(400, "senha_invalida");
  const vaga = await reservarTentativa(env, request);
  if (vaga === null) return erro(429, "muitas_tentativas");
  if (!(await senhaConfere(env, senha))) return erro(401, "senha_errada");
  await liberarTentativa(env, vaga);
  return json({ ok: true }, 200, { "Set-Cookie": await cookieDeSessao(request, env) });
}
