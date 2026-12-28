// GET /api/relatorios?periodo=semana|mes|trimestre&ref=AAAA-MM-DD&filtro=tudo|area:item
import { json, erro } from "../_lib/resposta.js";
import { hojeBrasil, dataValida } from "../_lib/tempo.js";
import { PERIODOS, periodoDe } from "../_lib/periodos.js";
import { lancamentosDoIntervalo, valoresDoCaseiro, paraTela } from "../_lib/banco.js";
import { caseiroNoIntervalo } from "../_lib/caseiro.js";
import { lerFiltro, noFiltro, resumir, gastosPorTipo, vendasPorTipo } from "../_lib/totais.js";

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const hoje = hojeBrasil();
  const periodo = q.get("periodo") || "mes", ref = q.get("ref") || hoje;
  const filtro = lerFiltro(q.get("filtro") || "tudo");
  if (!PERIODOS.includes(periodo)) return erro(400, "periodo_invalido");
  if (!dataValida(ref)) return erro(400, "data_invalida");
  if (!filtro) return erro(400, "filtro_invalido");
  const p = periodoDe(periodo, ref, hoje);
  const lancamentos = (await lancamentosDoIntervalo(env, p.de, p.ate)).filter((l) => noFiltro(l, filtro));
  const caseiro = filtro.caseiro ? caseiroNoIntervalo(await valoresDoCaseiro(env), p.de, p.ate, hoje.slice(0, 7)) : 0;
  return json({
    ...p,
    ...resumir(lancamentos, caseiro),
    vendas_por_tipo: vendasPorTipo(lancamentos),
    gastos_por_tipo: gastosPorTipo(lancamentos, caseiro),
    lancamentos: lancamentos.map(paraTela),
  });
}
