// Formulário com envio protegido: trava o botão, mostra o erro ali mesmo sem apagar o que foi digitado.
import { el } from "./dom.js";
import { controleDeEnvio } from "./chave-envio.js";

// "nos" só é passado quando a disposição não é um campo atrás do outro.
export function formulario({ titulo, campos, nos = campos.map((c) => c.no), botao, salvo = "Lançamento salvo.", salvar, depois, comChave = false }) {
  const envio = controleDeEnvio();
  // Se o dia virou com a página aberta, a data que ninguém mexeu passa a ser hoje. Com um envio sem resposta, fica como foi enviada.
  const atualizar = () => { if (!envio.pendente()) campos.forEach((c) => c.atualizar?.()); };
  const erro = el("p", { class: "aviso erro", role: "alert", hidden: true });
  const certo = el("p", { class: "aviso", role: "status", hidden: true });
  const enviar = el("button", { class: "botao", type: "submit", texto: botao });
  const no = el("form", { class: "cartao", novalidate: true }, el("h2", { texto: titulo }), nos, erro, certo, enviar);
  no.addEventListener("input", () => { certo.hidden = true; });
  no.addEventListener("focusin", atualizar);
  no.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (enviar.disabled) return;
    erro.hidden = certo.hidden = true;
    enviar.disabled = true;
    try {
      atualizar();
      const valores = {};
      for (const c of campos) valores[c.nome] = c.ler();
      await salvar(comChave ? { ...valores, chave_envio: envio.chavePara(valores) } : valores);
      envio.concluir();
      campos.forEach((c) => c.limpar());
      certo.textContent = salvo;
      certo.hidden = false;
      depois?.();
    } catch (e) {
      erro.textContent = e.message;
      erro.hidden = false;
    } finally {
      enviar.disabled = false;
    }
  });
  return no;
}
