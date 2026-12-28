// Período do relatório: semana (segunda a domingo), mês ou 3 meses (o da data e os dois anteriores).
// "anterior" e "proximo" são datas de referência; proximo é null quando o período seguinte ainda não começou.
import { inicioSemana, somarDias, somarMeses, primeiroDia, ultimoDia } from "./tempo.js";

export const PERIODOS = ["semana", "mes", "trimestre"];

export function periodoDe(tipo, ref, hoje) {
  let de, ate, anterior, seguinte;
  if (tipo === "semana") {
    de = inicioSemana(ref); ate = somarDias(de, 6);
    anterior = somarDias(de, -7); seguinte = somarDias(de, 7);
  } else {
    const mes = ref.slice(0, 7), tamanho = tipo === "trimestre" ? 3 : 1;
    de = primeiroDia(somarMeses(mes, 1 - tamanho)); ate = ultimoDia(mes);
    anterior = primeiroDia(somarMeses(mes, -tamanho));
    seguinte = primeiroDia(somarMeses(mes, tamanho));
  }
  return { de, ate, anterior, proximo: ate < hoje ? (seguinte > hoje ? hoje : seguinte) : null };
}
