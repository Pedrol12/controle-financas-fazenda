// GET /api/caseiro: valor do mês atual e o histórico. POST { mes, valor_centavos }: vale a partir do mês escolhido.
import { json, erro, lerJson } from "../_lib/resposta.js";
import { hojeBrasil } from "../_lib/tempo.js";
import { validarCaseiro } from "../_lib/validacao.js";
import { valoresDoCaseiro } from "../_lib/banco.js";
import { valorDoMes } from "../_lib/caseiro.js";

export async function onRequestGet({ env }) {
  const valores = await valoresDoCaseiro(env);
  const mes = hojeBrasil().slice(0, 7);
  return json({ mes, atual_centavos: valorDoMes(valores, mes, mes), primeiro_mes: valores[0]?.a_partir_mes || mes, valores });
}

export async function onRequestPost({ request, env }) {
  const l = await lerJson(request);
  if (l.negado) return l.negado;
  const valores = await valoresDoCaseiro(env);
  const v = validarCaseiro(l.corpo, valores[0]?.a_partir_mes || hojeBrasil().slice(0, 7));
  if (v.erro) return erro(400, v.erro);
  await env.DB
    .prepare("INSERT INTO caseiro_valores (a_partir_mes, valor_centavos, escolhido) VALUES (?, ?, 1) ON CONFLICT (a_partir_mes) DO UPDATE SET valor_centavos = excluded.valor_centavos, escolhido = 1")
    .bind(v.dados.mes, v.dados.valor_centavos).run();
  return json({ ok: true }, 201);
}
