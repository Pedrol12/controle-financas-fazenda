// Chave de cada preenchimento. Repetir o mesmo envio (rede caiu depois de gravar) usa a mesma chave.
// Usa getRandomValues porque randomUUID não existe em http na rede local.
function novaChave() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
}

export function controleDeEnvio() {
  let conteudo = null, chave = null;
  return {
    // A chave só muda se o conteúdo mudar ou depois de salvar.
    chavePara(valores) {
      const atual = JSON.stringify(valores);
      if (atual !== conteudo) { conteudo = atual; chave = novaChave(); }
      return chave;
    },
    concluir() { conteudo = chave = null; },
    pendente: () => chave !== null,
  };
}
