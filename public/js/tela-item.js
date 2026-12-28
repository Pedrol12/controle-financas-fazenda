// Telas de Animais e Plantações: escolha do item, quantidade atual (animais), lançamentos e lista.
import { el } from "./dom.js";
import { buscar } from "./api.js";
import { unidades } from "./numeros.js";
import { dataBr } from "./datas.js";
import { ANIMAIS, PLANTACOES, porId } from "./cadastros.js";
import { formCusto, formVendaAnimal, formVendaPlantacao, formContagem } from "./formularios-lancamento.js";
import { listaDeLancamentos } from "./lista.js";
import { carregar } from "./resumo.js";

// Botões que abrem um formulário de cada vez, sem perder o que foi digitado no outro.
function abas(opcoes) {
  const botoes = opcoes.map(([rotulo, painel]) => el("button", { type: "button", texto: rotulo, "aria-pressed": "false", onclick: () => {
    const abrir = painel.hidden;
    opcoes.forEach(([, p], i) => { p.hidden = true; botoes[i].setAttribute("aria-pressed", "false"); });
    painel.hidden = !abrir;
    botoes[opcoes.findIndex(([, p]) => p === painel)].setAttribute("aria-pressed", String(abrir));
  } }));
  opcoes.forEach(([, p]) => { p.hidden = true; });
  return [el("div", { class: "opcoes" }, botoes), ...opcoes.map(([, p]) => p)];
}

function rebanho(r) {
  return [
    el("h2", { texto: "Quantidade atual" }),
    el("p", { class: "destaque", id: "quantidade-atual", texto: r.informada ? unidades(r.quantidade) : "não informada" }),
    r.informada && el("p", { class: "suave", texto: "Contagem de " + dataBr(r.contada_em) + ", já descontadas as vendas de animais." }),
    r.recontar && el("p", { class: "aviso erro", texto: "Foi vendido mais do que havia. Lance uma nova contagem." }),
  ].filter(Boolean);
}

function tela(area, lista, rota) {
  return (no, escolhido) => {
    const item = porId(lista, escolhido) || lista[0];
    const numeros = el("div", { class: "pilha" });
    const historico = el("div", { class: "pilha" });
    const atualizar = () => carregar(historico, () => buscar("/api/lancamentos?area=" + area + "&item=" + item.id), (d) => {
      if (d.rebanho) numeros.replaceChildren(...rebanho(d.rebanho));
      historico.replaceChildren(listaDeLancamentos(d.lancamentos, atualizar),
        ...(d.lancamentos.length === d.limite ? [el("p", { class: "suave", texto: "Aparecem os " + d.limite + " lançamentos mais recentes." })] : []));
    });
    const paineis = [["Lançar custo", formCusto(area, item.id, atualizar)],
      ["Lançar venda", area === "animal" ? formVendaAnimal(item, atualizar) : formVendaPlantacao(item.id, atualizar)]];

    no.append(
      el("h1", { texto: area === "animal" ? "Animais" : "Plantações" }),
      el("div", { class: "opcoes" }, lista.map((x) => el("a", { href: "#" + rota + "/" + x.id, "aria-current": String(x === item), texto: x.nome }))),
      el("h2", { texto: item.nome }));
    if (area === "animal") {
      const contagem = formContagem(item.id, atualizar);
      contagem.hidden = true;
      const abrir = el("button", { class: "botao claro", type: "button", texto: "Lançar contagem", onclick: () => { contagem.hidden = !contagem.hidden; } });
      no.append(el("section", { class: "cartao" }, numeros, abrir), contagem);
    }
    no.append(...abas(paineis), el("section", { class: "cartao" }, el("h2", { texto: "Lançamentos" }), historico));
    atualizar();
  };
}

export const telaAnimais = tela("animal", ANIMAIS, "animais");
export const telaPlantacoes = tela("plantacao", PLANTACOES, "plantacoes");
