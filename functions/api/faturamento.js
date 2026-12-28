// GET /api/faturamento?mes=AAAA-MM: quanto entrou, quanto gastou, resultado e as partes.
import { json, erro } from "../_lib/resposta.js";
import { hojeBrasil, mesValido, primeiroDia, ultimoDia, somarMeses } from "../_lib/tempo.js";
import { lancamentosDoIntervalo, valoresDoCaseiro } from "../_lib/banco.js";
import { caseiroNoIntervalo } from "../_lib/caseiro.js";
import { resumir, separarPorParte } from "../_lib/totais.js";

export async function onRequestGet({ request, env }) {
  const mesAtual = hojeBrasil().slice(0, 7);
  const mes = new URL(request.url).searchParams.get("mes") || mesAtual;
  if (!mesValido(mes)) return erro(400, "mes_invalido");
  const de = primeiroDia(mes), ate = ultimoDia(mes);
  const lancamentos = await lancamentosDoIntervalo(env, de, ate);
  const caseiro = caseiroNoIntervalo(await valoresDoCaseiro(env), de, ate, mesAtual);
  return json({
    mes,
    anterior: somarMeses(mes, -1),
    proximo: mes < mesAtual ? somarMeses(mes, 1) : null,
    ...resumir(lancamentos, caseiro),
    partes: separarPorParte(lancamentos, caseiro),
  });
}
