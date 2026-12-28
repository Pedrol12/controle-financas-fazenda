// Datas "AAAA-MM-DD" e meses "AAAA-MM" no fuso de São Paulo. Funções puras.
const formatador = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const emUtc = (dia) => new Date(dia + "T00:00:00Z");
const texto = (d) => d.toISOString().slice(0, 10);

export const hojeBrasil = (ms = Date.now()) => formatador.format(new Date(ms));
export function dataValida(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s) || s < "2000-01-01") return false;
  const d = emUtc(s);
  return !isNaN(d) && texto(d) === s;
}
export const mesValido = (s) => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) && s >= "2000-01";
export const somarDias = (dia, n) => texto(new Date(emUtc(dia).getTime() + n * 86400000));
export const inicioSemana = (dia) => somarDias(dia, -((emUtc(dia).getUTCDay() + 6) % 7)); // segunda-feira
export function somarMeses(mes, n) {
  const [a, m] = mes.split("-").map(Number);
  return texto(new Date(Date.UTC(a, m - 1 + n, 1))).slice(0, 7);
}
export function diasNoMes(mes) {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}
export const primeiroDia = (mes) => mes + "-01";
export const ultimoDia = (mes) => mes + "-" + diasNoMes(mes);
