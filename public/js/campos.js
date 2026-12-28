// Campos de formulário. Cada um devolve { no, nome, ler(), limpar() }; ler() lança Error com a frase para a tela.
import { el } from "./dom.js";
import { paraInteiro } from "./numeros.js";
import { hoje } from "./datas.js";
import { TAMANHO_COMENTARIO } from "./cadastros.js";

export function numero(nome, rotulo, casas, { opcional = false } = {}) {
  const input = el("input", { type: "text", name: nome, inputmode: casas ? "decimal" : "numeric", autocomplete: "off" });
  return {
    no: el("label", { class: "campo" }, rotulo, input), nome, input,
    limpar: () => { input.value = ""; },
    ler() {
      if (!input.value.trim()) {
        if (opcional) return null;
        throw new Error("Preencha o campo " + rotulo + ".");
      }
      const n = paraInteiro(input.value, casas);
      if (n === null) throw new Error("Não entendi o campo " + rotulo + (casas ? ". Use vírgula para os decimais, como 1.234,5." : ". Use um número inteiro."));
      return n;
    },
  };
}

export function data(nome = "data") {
  const input = el("input", { type: "date", name: nome, required: true, max: hoje(), value: hoje() });
  let mexido = false;
  input.addEventListener("input", () => { mexido = true; });
  const atualizar = () => {
    input.max = hoje();
    if (!mexido) input.value = hoje();
  };
  return { no: el("label", { class: "campo" }, "Data", input), nome, atualizar, ler: () => input.value, limpar: () => { mexido = false; atualizar(); } };
}

export function comentario() {
  const rotulo = el("span", { texto: "Comentário (opcional)" });
  const input = el("textarea", { name: "comentario", maxlength: TAMANHO_COMENTARIO, rows: 2 });
  return {
    no: el("label", { class: "campo" }, rotulo, input), nome: "comentario",
    ler: () => input.value,
    limpar: () => { input.value = ""; },
    obrigatorio: (sim) => { rotulo.textContent = sim ? "Comentário (obrigatório)" : "Comentário (opcional)"; },
  };
}

// Botões de escolha única.
export function escolha(nome, rotulo, opcoes, aoMudar = () => {}) {
  const radios = opcoes.map((o, i) => el("input", { type: "radio", name: nome, value: o.id, checked: i === 0, onchange: () => aoMudar(o.id) }));
  return {
    no: el("fieldset", {}, el("legend", { texto: rotulo }), el("div", { class: "opcoes" }, opcoes.map((o, i) => el("label", {}, radios[i], el("span", { texto: o.nome }))))),
    nome,
    ler: () => radios.find((r) => r.checked).value,
    limpar: () => {},
  };
}
