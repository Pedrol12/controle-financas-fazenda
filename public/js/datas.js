// Datas na tela: hoje em São Paulo e formatos em português.
const emSaoPaulo = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const nomeDoMes = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });

export const hoje = () => emSaoPaulo.format(new Date());
export const dataBr = (dia) => dia.split("-").reverse().join("/");
export function mesPorExtenso(mes) {
  const t = nomeDoMes.format(new Date(mes + "-01T00:00:00Z"));
  return t[0].toUpperCase() + t.slice(1);
}
