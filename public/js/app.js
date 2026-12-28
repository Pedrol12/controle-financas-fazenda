// Entrada com senha e troca de telas pelo endereço (#tela/item).
import { el } from "./dom.js";
import { buscar, enviar, quandoPerderSessao } from "./api.js";
import { telaFaturamento } from "./tela-faturamento.js";
import { telaAnimais, telaPlantacoes } from "./tela-item.js";
import { telaCustos } from "./tela-custos.js";
import { telaRelatorios } from "./tela-relatorios.js";

const TELAS = { faturamento: telaFaturamento, animais: telaAnimais, plantacoes: telaPlantacoes, custos: telaCustos, relatorios: telaRelatorios };
const entrada = document.getElementById("entrada");
const sistema = document.getElementById("sistema");
const conteudo = document.getElementById("conteudo");
const form = document.getElementById("form-entrada");

function desenhar() {
  const [nome, item] = location.hash.slice(1).split("/");
  const atual = Object.hasOwn(TELAS, nome) ? nome : "faturamento";
  document.querySelectorAll(".menu a").forEach((a) => a.setAttribute("aria-current", a.hash === "#" + atual ? "page" : "false"));
  const tela = el("div", { class: "tela", "data-tela": atual });
  conteudo.replaceChildren(tela);
  TELAS[atual](tela, item);
}
function mostrar(logado) {
  entrada.hidden = logado;
  sistema.hidden = !logado;
}
// Se a sessão cair no meio de um lançamento, a tela fica guardada por trás e volta como estava.
quandoPerderSessao(() => mostrar(false));

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const erro = form.querySelector(".erro");
  const botao = form.querySelector("button");
  erro.hidden = true;
  botao.disabled = true;
  try {
    await enviar("/api/conta/entrar", { senha: form.senha.value });
    form.reset();
    mostrar(true);
    if (!conteudo.childElementCount) desenhar();
  } catch (e) {
    erro.textContent = e.message;
    erro.hidden = false;
  } finally {
    botao.disabled = false;
  }
});
const sair = document.getElementById("sair");
sair.addEventListener("click", async () => {
  const erro = document.getElementById("erro-sair");
  erro.hidden = true;
  sair.disabled = true;
  try {
    await enviar("/api/conta/sair", {});
    location.reload(); // limpa o que estava na tela
  } catch (e) {
    erro.textContent = e.message;
    erro.hidden = false;
    sair.disabled = false;
  }
});
window.addEventListener("hashchange", () => { if (!sistema.hidden) desenhar(); });

buscar("/api/conta/eu").then(() => { mostrar(true); desenhar(); }).catch(() => mostrar(false));
