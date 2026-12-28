// Caseiro: entra sozinho nas contas. valores = linhas de caseiro_valores { a_partir_mes, valor_centavos }.
import { diasNoMes, somarDias } from "./tempo.js";

const DIVISOR = 377580; // múltiplo comum de 28, 29, 30 e 31: a soma dos dias fica inteira até o arredondamento final

// Valor cheio do mês. Antes do primeiro valor e em mês futuro, zero.
export function valorDoMes(valores, mes, mesAtual) {
  if (mes > mesAtual) return 0;
  let escolhido = null;
  for (const v of valores) if (v.a_partir_mes <= mes && (!escolhido || v.a_partir_mes > escolhido.a_partir_mes)) escolhido = v;
  return escolhido ? escolhido.valor_centavos : 0;
}
// Soma dia a dia (valor do mês ÷ dias do mês) e arredonda só no fim. Meses inteiros dão o valor exato.
export function caseiroNoIntervalo(valores, de, ate, mesAtual) {
  let soma = 0;
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    const mes = dia.slice(0, 7);
    soma += valorDoMes(valores, mes, mesAtual) * (DIVISOR / diasNoMes(mes));
  }
  return Math.round(soma / DIVISOR);
}
