// Totais de faturamento e relatórios. Funções puras: recebem os lançamentos já sem os cancelados.
import { ANIMAIS, PLANTACOES, CUSTOS, CASEIRO, PRODUTOS, VENDA_PLANTACAO, porId } from "../../public/js/cadastros.js";

const somar = (lista) => lista.reduce((s, l) => s + l.valor_centavos, 0);
const AREAS = { animal: ANIMAIS, plantacao: PLANTACOES, geral: [CASEIRO, ...CUSTOS.geral] };

// Filtro do relatório: "tudo" ou "area:item". Devolve null se não existir.
export function lerFiltro(filtro) {
  if (filtro === "tudo") return { area: null, item: null, caseiro: true };
  const [area, item, resto] = String(filtro).split(":");
  if (resto !== undefined || !Object.hasOwn(AREAS, area) || !porId(AREAS[area], item)) return null;
  return { area, item, caseiro: area === "geral" && item === CASEIRO.id };
}
export const noFiltro = (l, f) => !f.area || (l.area === f.area && l.item === f.item);

export function resumir(lancamentos, caseiroCentavos) {
  const vendas = somar(lancamentos.filter((l) => l.tipo === "venda"));
  const gastos = somar(lancamentos.filter((l) => l.tipo === "custo")) + caseiroCentavos;
  const resultado = vendas - gastos;
  return {
    vendas_centavos: vendas,
    gastos_centavos: gastos,
    resultado_centavos: resultado,
    situacao: resultado < 0 ? "falta" : resultado > 0 ? "lucro" : "empate",
  };
}
// Vendas por tipo (animais, ovos, leite, plantações). Só os que têm venda.
export function vendasPorTipo(lancamentos) {
  const vendas = lancamentos.filter((l) => l.tipo === "venda");
  return [...PRODUTOS, VENDA_PLANTACAO]
    .map((p) => ({ nome: p.relatorio, valor_centavos: somar(vendas.filter((l) => l.categoria === p.id)) }))
    .filter((t) => t.valor_centavos > 0);
}
// Gastos e vendas separados por animal, plantação e despesa geral (faturamento).
export function separarPorParte(lancamentos, caseiroCentavos) {
  const parte = (area, x) => {
    const meus = lancamentos.filter((l) => l.area === area && l.item === x.id);
    return {
      area, item: x.id, nome: x.nome,
      vendas_centavos: somar(meus.filter((l) => l.tipo === "venda")),
      vendas_por_tipo: area === "animal" ? vendasPorTipo(meus) : [],
      gastos_centavos: somar(meus.filter((l) => l.tipo === "custo")) + (area === "geral" && x.id === CASEIRO.id ? caseiroCentavos : 0),
    };
  };
  return Object.entries(AREAS).flatMap(([area, itens]) => itens.map((x) => parte(area, x)));
}
// Gastos por tipo (relatório). Só devolve os tipos que têm gasto no período.
export function gastosPorTipo(lancamentos, caseiroCentavos) {
  const tipos = Object.entries(CUSTOS).flatMap(([area, lista]) =>
    lista.map((c) => ({
      nome: c.relatorio,
      valor_centavos: somar(lancamentos.filter((l) => l.tipo === "custo" && l.area === area && l.categoria === c.id)),
    })));
  tipos.push({ nome: CASEIRO.nome, valor_centavos: caseiroCentavos });
  return tipos.filter((t) => t.valor_centavos > 0);
}
