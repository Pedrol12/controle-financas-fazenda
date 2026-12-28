// POST /api/lancamentos/cancelar { id }: marca como cancelado (nada se apaga).
import { json, erro, lerJson } from "../../_lib/resposta.js";

export async function onRequestPost({ request, env }) {
  const l = await lerJson(request);
  if (l.negado) return l.negado;
  const { id } = l.corpo;
  if (!Number.isSafeInteger(id) || id < 1) return erro(400, "id_invalido");
  const r = await env.DB.prepare("UPDATE lancamentos SET cancelado_em = ? WHERE id = ? AND cancelado_em IS NULL").bind(Date.now(), id).run();
  return r.meta.changes ? json({ ok: true }) : erro(404, "nao_encontrado");
}
