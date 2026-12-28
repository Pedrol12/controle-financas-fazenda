// GET /api/lancamentos?area=&item= (lista; em animal traz a quantidade atual). POST /api/lancamentos grava custo ou venda.
import { json, erro, lerJson } from "../../_lib/resposta.js";
import { hojeBrasil } from "../../_lib/tempo.js";
import { validarAreaItem, validarLancamento } from "../../_lib/validacao.js";
import { lancamentosDoItem, dadosDaQuantidade, inserirLancamento, paraTela } from "../../_lib/banco.js";
import { quantidadeAtual } from "../../_lib/quantidade.js";

const LIMITE = 500;

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const area = q.get("area"), item = q.get("item");
  const problema = validarAreaItem(area, item);
  if (problema) return erro(400, problema);
  const lancamentos = (await lancamentosDoItem(env, area, item, LIMITE)).map(paraTela);
  const resposta = { lancamentos, limite: LIMITE };
  if (area === "animal") {
    const d = await dadosDaQuantidade(env, item);
    resposta.rebanho = quantidadeAtual(d.contagens, d.vendas);
  }
  return json(resposta);
}

export async function onRequestPost({ request, env }) {
  const l = await lerJson(request);
  if (l.negado) return l.negado;
  const v = validarLancamento(l.corpo, hojeBrasil());
  if (v.erro) return erro(400, v.erro);
  const { novo, lancamento } = await inserirLancamento(env, v.dados);
  if (!lancamento) return erro(409, "envio_cancelado");
  return json({ id: lancamento.id, lancamento: paraTela(lancamento) }, novo ? 201 : 200);
}
