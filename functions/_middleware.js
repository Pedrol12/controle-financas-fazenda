// Roda antes de tudo. Em /api: recusa escrita vinda de outro site, exige sessão (menos para entrar) e esconde o detalhe de erros.
import { erro } from "./_lib/resposta.js";
import { sessaoValida } from "./_lib/sessao.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const caminho = url.pathname.toLowerCase();
  if (caminho !== "/api" && !caminho.startsWith("/api/")) return context.next();
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origem = request.headers.get("Origin");
    if (origem && origem !== url.origin) return erro(403, "origem_invalida");
  }
  try {
    if (url.pathname !== "/api/conta/entrar" && !(await sessaoValida(request, env))) return erro(401, "nao_autorizado");
    return await context.next();
  } catch (e) {
    console.error("erro não tratado em " + url.pathname, e);
    return erro(500, "interno");
  }
}
