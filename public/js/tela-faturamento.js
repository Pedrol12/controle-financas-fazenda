// Tela inicial: quanto entrou e gastou no mês e quanto falta para dar lucro. Os totais vêm do servidor.
import { el } from "./dom.js";
import { buscar } from "./api.js";
import { dinheiro } from "./numeros.js";
import { mesPorExtenso } from "./datas.js";
import { resultado, navegar, carregar } from "./resumo.js";

let mesEscolhido = "";
const GRUPOS = [["animal", "Animais"], ["plantacao", "Plantações"], ["geral", "Gastos gerais"]];

function parte(p) {
  return el("li", { "data-parte": p.area + ":" + p.item },
    el("span", { class: "nome", texto: p.nome }),
    el("span", { class: "valores" },
      p.area !== "geral" && el("span", { class: "venda", texto: "Vendas " + dinheiro(p.vendas_centavos) }),
      el("span", { class: "gasto", texto: "Gastos " + dinheiro(p.gastos_centavos) })),
    p.vendas_por_tipo.map((t) => el("span", { class: "detalhe", texto: t.nome + ": " + dinheiro(t.valor_centavos) })));
}

export function telaFaturamento(tela) {
  const caixa = el("div", { class: "pilha" });
  tela.append(el("h1", { texto: "Faturamento" }), caixa);
  const ir = (mes) => mes && (() => { mesEscolhido = mes; mostrar(); });
  function mostrar() {
    carregar(caixa, () => buscar("/api/faturamento?mes=" + mesEscolhido), (d) => {
      caixa.replaceChildren(
        navegar(mesPorExtenso(d.mes), ir(d.anterior), ir(d.proximo)),
        resultado(d),
        el("div", { class: "grupos" }, GRUPOS.map(([area, nome]) =>
          el("section", { class: "cartao" }, el("h2", { texto: nome }), el("ul", { class: "linhas" }, d.partes.filter((p) => p.area === area).map(parte))))));
    });
  }
  mostrar();
}
