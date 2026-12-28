// Parte do caseiro em Custos gerais: valor atual, mudança a partir de um mês e histórico.
import { el } from "./dom.js";
import { buscar, enviar } from "./api.js";
import { dinheiro, paraCampo } from "./numeros.js";
import { mesPorExtenso } from "./datas.js";
import { formulario } from "./formulario.js";
import { numero } from "./campos.js";
import { carregar } from "./resumo.js";

const mesMais = (mes, n) => {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};

// Do mês da instalação até um ano depois do mês atual.
function campoMes(primeiro, atual) {
  const meses = [];
  for (let m = primeiro; m <= mesMais(atual, 12); m = mesMais(m, 1)) meses.push(m);
  const select = el("select", { name: "mes" }, meses.map((m) => el("option", { value: m, selected: m === atual, texto: mesPorExtenso(m) })));
  return { no: el("label", { class: "campo" }, "Vale a partir de", select), nome: "mes", ler: () => select.value, limpar: () => {} };
}

export function parteCaseiro(no) {
  const resumo = el("section", { class: "cartao" });
  const caixaForm = el("div", { class: "pilha" });
  no.append(resumo, caixaForm);
  const mostrar = () => carregar(resumo, () => buscar("/api/caseiro"), (d) => {
    resumo.replaceChildren(
      el("h2", { texto: "Caseiro" }),
      el("p", { class: "destaque gasto", id: "caseiro-atual", texto: dinheiro(d.atual_centavos) + " por mês" }),
      el("p", { class: "suave", texto: "Entra sozinho nas contas, sem precisar lançar." }),
      el("ul", { class: "linhas" }, [...d.valores].reverse().map((v) =>
        el("li", {}, el("span", { texto: "A partir de " + mesPorExtenso(v.a_partir_mes) }), el("strong", { texto: dinheiro(v.valor_centavos) })))));
    if (caixaForm.childElementCount) return; // o formulário é montado uma vez só, para não apagar o "salvo"
    const valor = numero("valor_centavos", "Valor por mês (R$)", 2);
    if (d.atual_centavos) valor.input.value = paraCampo(d.atual_centavos);
    caixaForm.append(formulario({
      titulo: "Mudar o valor", botao: "Salvar valor", salvo: "Valor do caseiro salvo.",
      campos: [campoMes(d.primeiro_mes, d.mes), { ...valor, limpar: () => {} }],
      salvar: (v) => enviar("/api/caseiro", v),
      depois: mostrar,
    }));
  });
  mostrar();
}
