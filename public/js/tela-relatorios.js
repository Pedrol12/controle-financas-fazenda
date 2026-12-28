// Relatórios de semana, mês ou 3 meses, da fazenda toda ou de uma parte. Os totais vêm do servidor.
import { el } from "./dom.js";
import { buscar } from "./api.js";
import { dinheiro } from "./numeros.js";
import { dataBr, hoje } from "./datas.js";
import { ANIMAIS, PLANTACOES, CUSTOS, CASEIRO } from "./cadastros.js";
import { listaDeLancamentos } from "./lista.js";
import { resultado, navegar, carregar } from "./resumo.js";

const PERIODOS = [["semana", "Semana"], ["mes", "Mês"], ["trimestre", "3 meses"]];
const escolhas = { periodo: "mes", ref: "", filtro: "tudo" };

function seletorDeFiltro(aoMudar) {
  const grupo = (rotulo, area, lista) => el("optgroup", { label: rotulo }, lista.map((x) => el("option", { value: area + ":" + x.id, texto: x.nome })));
  const select = el("select", { name: "filtro", onchange: () => aoMudar(select.value) },
    el("option", { value: "tudo", texto: "Fazenda toda" }),
    grupo("Animais", "animal", ANIMAIS), grupo("Plantações", "plantacao", PLANTACOES), grupo("Despesas gerais", "geral", [CASEIRO, ...CUSTOS.geral]));
  select.value = escolhas.filtro;
  return el("label", { class: "campo" }, "Ver", select);
}

const porTipo = (titulo, classe, tipos, vazio) => el("section", { class: "cartao " + classe },
  el("h2", { texto: titulo }),
  tipos.length
    ? el("ul", { class: "linhas" }, tipos.map((t) => el("li", {}, el("span", { class: "nome", texto: t.nome }), el("strong", { texto: dinheiro(t.valor_centavos) }))))
    : el("p", { class: "suave", texto: vazio }));

export function telaRelatorios(tela) {
  const caixa = el("div", { class: "pilha" });
  const botoes = PERIODOS.map(([id, nome]) => el("button", { type: "button", texto: nome, "aria-pressed": String(id === escolhas.periodo), onclick: () => {
    escolhas.periodo = id;
    botoes.forEach((b, i) => b.setAttribute("aria-pressed", String(PERIODOS[i][0] === id)));
    mostrar();
  } }));
  const ir = (ref) => ref && (() => { escolhas.ref = ref; mostrar(); });
  function mostrar() {
    const q = new URLSearchParams({ periodo: escolhas.periodo, ref: escolhas.ref || hoje(), filtro: escolhas.filtro });
    carregar(caixa, () => buscar("/api/relatorios?" + q), (d) => {
      caixa.replaceChildren(
        navegar(dataBr(d.de) + " a " + dataBr(d.ate), ir(d.anterior), ir(d.proximo)),
        resultado(d),
        el("div", { class: "grupos" },
          porTipo("Vendas", "vendas-por-tipo", d.vendas_por_tipo, "Nenhuma venda no período."),
          porTipo("Gastos por tipo", "gastos-por-tipo", d.gastos_por_tipo, "Nenhum gasto no período.")),
        el("section", { class: "cartao" }, el("h2", { texto: "Lançamentos" }), listaDeLancamentos(d.lancamentos, mostrar, "Nenhum lançamento no período.")));
    });
  }
  tela.append(el("h1", { texto: "Relatórios" }), el("div", { class: "opcoes" }, botoes), seletorDeFiltro((f) => { escolhas.filtro = f; mostrar(); }), caixa);
  mostrar();
}
