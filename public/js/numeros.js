// Digitação brasileira ("1.234,56") para inteiro, sem passar por número quebrado, e exibição em pt-BR.

// casas = casas decimais guardadas no inteiro (dinheiro 2, litros e quilos 3, unidades 0). Devolve null se não entender.
export function paraInteiro(texto, casas) {
  const limpo = String(texto).trim().replace(/^R\$\s*/, "");
  const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/.exec(limpo);
  if (!m || (m[2] || "").length > casas) return null;
  const n = Number(m[1].replace(/\./g, "") + (m[2] || "").padEnd(casas, "0"));
  return Number.isSafeInteger(n) ? n : null;
}
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const dinheiro = (centavos) => moeda.format(centavos / 100);
const comCasas = (casas) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas });
export const unidades = (n) => comCasas(0).format(n);
export const milesimos = (n) => comCasas(3).format(n / 1000); // gramas para kg, mililitros para litros
// Valor para preencher um campo de dinheiro: 310000 vira "3.100,00".
export const paraCampo = (centavos) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 }).format(centavos / 100);
