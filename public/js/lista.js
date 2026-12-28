// Lista de lançamentos com cancelamento confirmado dentro da própria página.
import { el } from "./dom.js";
import { enviar } from "./api.js";
import { dinheiro, unidades, milesimos } from "./numeros.js";
import { dataBr } from "./datas.js";
import { ANIMAIS, PLANTACOES, CUSTOS, COMBUSTIVEIS, PRODUTOS, porId, nomeDe } from "./cadastros.js";

function titulo(l) {
  if (l.area === "geral") return nomeDe(CUSTOS.geral, l.categoria);
  const nome = nomeDe(l.area === "animal" ? ANIMAIS : PLANTACOES, l.item);
  if (l.tipo === "custo") return nome + ": " + nomeDe(CUSTOS[l.area], l.categoria);
  return nome + ": " + (l.area === "animal" ? porId(PRODUTOS, l.categoria).relatorio.toLowerCase() : "venda");
}
function detalhes(l) {
  const partes = [dataBr(l.data)];
  if (l.quantidade) {
    const [um, varios] = l.categoria === "ovos" ? ["ovo", "ovos"] : ["animal", "animais"];
    partes.push(unidades(l.quantidade) + " " + (l.quantidade === 1 ? um : varios));
  }
  if (l.peso_g) partes.push(milesimos(l.peso_g) + " kg");
  if (l.litros_ml) partes.push(milesimos(l.litros_ml) + " L" + (l.combustivel ? " de " + nomeDe(COMBUSTIVEIS, l.combustivel).toLowerCase() : ""));
  if (l.preco_litro_centavos !== null) partes.push(dinheiro(l.preco_litro_centavos) + " por litro");
  return partes.join(" · ");
}

function linha(l, aoCancelar) {
  const area = el("div", { class: "confirmar cancelar" });
  const erro = el("p", { class: "aviso erro", role: "alert", hidden: true });
  const pedir = () => area.replaceChildren(el("button", { class: "botao claro", type: "button", texto: "Cancelar lançamento", onclick: confirmar }));
  function confirmar() {
    const sim = el("button", { class: "botao perigo", type: "button", texto: "Sim, cancelar" });
    sim.addEventListener("click", async () => {
      sim.disabled = true;
      erro.hidden = true;
      try {
        await enviar("/api/lancamentos/cancelar", { id: l.id });
        aoCancelar();
      } catch (e) {
        erro.textContent = e.message;
        erro.hidden = false;
        sim.disabled = false;
      }
    });
    area.replaceChildren(el("strong", { texto: "Cancelar este lançamento?" }), sim, el("button", { class: "botao claro", type: "button", texto: "Não", onclick: pedir }), erro);
  }
  pedir();
  return el("li", {},
    el("span", { class: "nome", texto: titulo(l) }),
    el("strong", { class: l.tipo === "venda" ? "venda" : "gasto", texto: dinheiro(l.valor_centavos) }),
    el("span", { class: "detalhe", texto: detalhes(l) }),
    l.comentario && el("span", { class: "detalhe", texto: l.comentario }),
    area);
}

export function listaDeLancamentos(lancamentos, aoCancelar, vazio = "Nenhum lançamento ainda.") {
  if (!lancamentos.length) return el("p", { class: "suave", texto: vazio });
  return el("ul", { class: "linhas" }, lancamentos.map((l) => linha(l, aoCancelar)));
}
