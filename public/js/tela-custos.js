// Custos gerais: caseiro, combustível, remédios em geral e outros.
import { el } from "./dom.js";
import { buscar } from "./api.js";
import { CASEIRO, CUSTOS, porId } from "./cadastros.js";
import { formGeral } from "./formularios-lancamento.js";
import { listaDeLancamentos } from "./lista.js";
import { parteCaseiro } from "./tela-caseiro.js";
import { carregar } from "./resumo.js";

const ITENS = [CASEIRO, ...CUSTOS.geral];

export function telaCustos(tela, escolhido) {
  const item = porId(ITENS, escolhido) || ITENS[0];
  tela.append(
    el("h1", { texto: "Custos gerais" }),
    el("div", { class: "opcoes" }, ITENS.map((x) => el("a", { href: "#custos/" + x.id, "aria-current": String(x === item), texto: x.nome }))));
  if (item === CASEIRO) return parteCaseiro(tela);

  const historico = el("div", { class: "pilha" });
  const atualizar = () => carregar(historico, () => buscar("/api/lancamentos?area=geral&item=" + item.id), (d) => {
    historico.replaceChildren(listaDeLancamentos(d.lancamentos, atualizar));
  });
  tela.append(formGeral(item.id, atualizar), el("section", { class: "cartao" }, el("h2", { texto: "Lançamentos" }), historico));
  atualizar();
}
