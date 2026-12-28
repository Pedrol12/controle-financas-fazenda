// Peças usadas no faturamento e nos relatórios: frase do resultado e navegação entre períodos.
import { el } from "./dom.js";
import { dinheiro } from "./numeros.js";

export function resultado(d) {
  const valor = dinheiro(Math.abs(d.resultado_centavos));
  const frase = d.situacao === "falta" ? "Falta " + valor + " para dar lucro" : d.situacao === "lucro" ? "Lucro de " + valor : "Empatou";
  return el("section", { class: "cartao resultado" },
    el("p", { class: "destaque " + (d.situacao === "falta" ? "gasto" : d.situacao === "lucro" ? "venda" : ""), texto: frase }),
    el("div", { class: "pares" },
      el("p", {}, "Entrou", el("strong", { class: "venda entrou", texto: dinheiro(d.vendas_centavos) })),
      el("p", {}, "Gastou", el("strong", { class: "gasto gastou", texto: dinheiro(d.gastos_centavos) }))));
}

export function navegar(rotulo, anterior, proximo) {
  const botao = (texto, acao) => el("button", { class: "botao claro", type: "button", texto, disabled: !acao, onclick: acao });
  return el("div", { class: "navegar" }, botao("Anterior", anterior), el("h2", { texto: rotulo }), botao("Próximo", proximo));
}

// Carrega e desenha; se der erro de rede, mostra a frase e o botão de tentar de novo.
export async function carregar(caixa, pedir, desenhar) {
  const vez = (caixa.vez = (caixa.vez || 0) + 1);
  try {
    const dados = await pedir();
    if (caixa.vez === vez) desenhar(dados);
  } catch (e) {
    if (caixa.vez !== vez) return;
    caixa.replaceChildren(el("p", { class: "aviso erro", role: "alert", texto: e.message }),
      el("button", { class: "botao claro", type: "button", texto: "Tentar de novo", onclick: () => carregar(caixa, pedir, desenhar) }));
  }
}
