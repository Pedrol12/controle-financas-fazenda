// Cria elementos sem innerHTML: todo texto entra como texto, nunca como HTML.
export function el(marca, atributos = {}, ...filhos) {
  const no = document.createElement(marca);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (nome.startsWith("on")) no.addEventListener(nome.slice(2), valor);
    else if (nome === "texto") no.textContent = valor;
    else no.setAttribute(nome, valor === true ? "" : valor);
  }
  no.append(...filhos.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return no;
}
