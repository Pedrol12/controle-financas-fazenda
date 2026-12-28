// Trava contra tentar senha em massa: no máximo 5 erros por IP a cada 15 minutos.
import { sha256Hex } from "./cripto.js";

const MAXIMO_TENTATIVAS = 5;
const JANELA_MS = 15 * 60 * 1000;

// Em IPv6, o bloco /64 inteiro conta como um só aparelho.
function chaveDoIp(ip) {
  const s = String(ip).trim().toLowerCase().split("%")[0];
  if (!s.includes(":") || s.includes(".")) return s;
  const [a, b] = s.split("::").map((t) => (t ? t.split(":") : []));
  const g = b ? [...a, ...new Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return g.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(":") + "::/64";
}
// Reserva a vaga ANTES de conferir a senha (INSERT condicional), para pedidos em paralelo não passarem do limite.
// Devolve o id da vaga ou null (limite atingido).
export async function reservarTentativa(env, request) {
  const chave = await sha256Hex(env.SESSION_KEY + "|" + chaveDoIp(request.headers.get("CF-Connecting-IP") || "0.0.0.0"));
  const agora = Date.now();
  await env.DB.prepare("DELETE FROM tentativas WHERE criado_em < ?").bind(agora - JANELA_MS).run();
  const r = await env.DB
    .prepare("INSERT INTO tentativas (chave, criado_em) SELECT ?, ? WHERE (SELECT COUNT(*) FROM tentativas WHERE chave = ?) < ?")
    .bind(chave, agora, chave, MAXIMO_TENTATIVAS).run();
  return r.meta.changes ? r.meta.last_row_id : null;
}
export async function liberarTentativa(env, id) {
  await env.DB.prepare("DELETE FROM tentativas WHERE id = ?").bind(id).run();
}
