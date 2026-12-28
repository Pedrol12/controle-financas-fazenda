// POST /api/contagens { animal, quantidade, data }: quantos animais há na data.
import { json, erro, lerJson } from "../_lib/resposta.js";
import { hojeBrasil } from "../_lib/tempo.js";
import { validarContagem } from "../_lib/validacao.js";

export async function onRequestPost({ request, env }) {
  const l = await lerJson(request);
  if (l.negado) return l.negado;
  const v = validarContagem(l.corpo, hojeBrasil());
  if (v.erro) return erro(400, v.erro);
  const d = v.dados;
  await env.DB.prepare("INSERT INTO contagens (animal, quantidade, data, criado_em) VALUES (?, ?, ?, ?)").bind(d.animal, d.quantidade, d.data, Date.now()).run();
  return json({ ok: true }, 201);
}
