// Confere o que chega da tela. Devolve { dados } prontos para gravar ou { erro: "codigo" }.
import { ANIMAIS, PLANTACOES, CUSTOS, COMBUSTIVEIS, PRODUTOS, VENDA_PLANTACAO, TAMANHO_COMENTARIO, porId } from "../../public/js/cadastros.js";
import { dataValida, mesValido } from "./tempo.js";

export const MAXIMOS = { valor: 1_000_000_000, quantidade: 1_000_000, peso_g: 10_000_000_000, litros_ml: 1_000_000_000 };
const ERROS_MEDIDA = { quantidade: "quantidade_invalida", peso_g: "peso_invalido", litros_ml: "litros_invalidos" };
const inteiro = (v, minimo, maximo) => Number.isSafeInteger(v) && v >= minimo && v <= maximo;
const CHAVE_ENVIO = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const itensDe = (area) => (area === "animal" ? ANIMAIS : area === "plantacao" ? PLANTACOES : CUSTOS.geral);

function conferirData(data, hoje) {
  if (!dataValida(data)) return "data_invalida";
  return data > hoje ? "data_futura" : null;
}
export function validarAreaItem(area, item) {
  if (!Object.hasOwn(CUSTOS, area)) return "area_invalida";
  return porId(itensDe(area), item) ? null : "item_invalido";
}
// Preenche dados[medida] quando válido; devolve o código do erro quando não.
function medir(c, dados, medida) {
  if (!inteiro(c[medida], 1, MAXIMOS[medida])) return ERROS_MEDIDA[medida];
  dados[medida] = c[medida];
  return null;
}

export function validarLancamento(c, hoje) {
  const { tipo, area, item } = c;
  if (tipo !== "custo" && tipo !== "venda") return { erro: "tipo_invalido" };
  const problema = validarAreaItem(area, item);
  if (problema) return { erro: problema };

  let categoria = c.categoria;
  if (tipo === "custo") {
    if (!porId(CUSTOS[area], categoria) || (area === "geral" && categoria !== item)) return { erro: "categoria_invalida" };
  } else if (area === "animal") {
    if (!porId(ANIMAIS, item).produtos.includes(categoria)) return { erro: "produto_invalido" };
  } else {
    if (area === "geral" || (categoria !== undefined && categoria !== VENDA_PLANTACAO.id)) return { erro: "categoria_invalida" };
    categoria = VENDA_PLANTACAO.id;
  }

  if (!inteiro(c.valor_centavos, 1, MAXIMOS.valor)) return { erro: "valor_invalido" };
  const dados = { tipo, area, item, categoria, valor_centavos: c.valor_centavos, quantidade: null, peso_g: null, litros_ml: null, combustivel: null };

  const medidas = [];
  if (tipo === "venda" && area === "animal") medidas.push(...porId(PRODUTOS, categoria).medidas);
  if (tipo === "venda" && area === "plantacao" && c.peso_g !== undefined && c.peso_g !== null) medidas.push("peso_g");
  if (area === "geral" && item === "combustivel") {
    if (!porId(COMBUSTIVEIS, c.combustivel)) return { erro: "combustivel_invalido" };
    dados.combustivel = c.combustivel;
    medidas.push("litros_ml");
  }
  for (const medida of medidas) {
    const e = medir(c, dados, medida);
    if (e) return { erro: e };
  }

  if (c.comentario !== undefined && typeof c.comentario !== "string") return { erro: "comentario_invalido" };
  dados.comentario = (c.comentario || "").trim();
  if (dados.comentario.length > TAMANHO_COMENTARIO) return { erro: "comentario_longo" };
  if (categoria === "outro" && !dados.comentario) return { erro: "comentario_obrigatorio" };

  const problemaData = conferirData(c.data, hoje);
  if (problemaData) return { erro: problemaData };
  dados.data = c.data;
  if (typeof c.chave_envio !== "string" || !CHAVE_ENVIO.test(c.chave_envio)) return { erro: "chave_invalida" };
  dados.chave_envio = c.chave_envio;
  return { dados };
}

export function validarContagem(c, hoje) {
  if (!porId(ANIMAIS, c.animal)) return { erro: "item_invalido" };
  if (!inteiro(c.quantidade, 0, MAXIMOS.quantidade)) return { erro: "quantidade_invalida" };
  const problema = conferirData(c.data, hoje);
  return problema ? { erro: problema } : { dados: { animal: c.animal, quantidade: c.quantidade, data: c.data } };
}

export function validarCaseiro(c, primeiroMes) {
  if (!mesValido(c.mes) || c.mes < primeiroMes) return { erro: "mes_invalido" };
  if (!inteiro(c.valor_centavos, 0, MAXIMOS.valor)) return { erro: "valor_caseiro_invalido" };
  return { dados: { mes: c.mes, valor_centavos: c.valor_centavos } };
}
