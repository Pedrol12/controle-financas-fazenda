// Fonte única dos cadastros (navegador e servidor). O id é chave no banco e nunca muda; o nome pode mudar.
// "produtos" = o que dá para vender de cada animal (ids de PRODUTOS).
export const ANIMAIS = [
  { id: "vaca", nome: "Vacas", produtos: ["animal", "leite"] },
  { id: "porco", nome: "Porcos", produtos: ["animal"] },
  { id: "cavalo", nome: "Cavalos", produtos: ["animal"] },
  { id: "galinha", nome: "Galinhas", produtos: ["animal", "ovos"] },
  { id: "codorna", nome: "Codornas", produtos: ["animal", "ovos"] },
];
// "medidas" = campos que a venda pede, além de valor, data e comentário.
export const PRODUTOS = [
  { id: "animal", nome: "Animais", relatorio: "Venda de animais", medidas: ["quantidade", "peso_g"] },
  { id: "ovos", nome: "Ovos", relatorio: "Venda de ovos", medidas: ["quantidade"] },
  { id: "leite", nome: "Leite", relatorio: "Venda de leite", medidas: ["litros_ml"] },
];
export const PLANTACOES = [
  { id: "milho", nome: "Milho" },
  { id: "abacaxi", nome: "Abacaxi" },
  { id: "tomate", nome: "Tomate" },
  { id: "pimenta", nome: "Pimenta" },
];
export const VENDA_PLANTACAO = { id: "venda", relatorio: "Venda das plantações" };
// Tipos de custo de cada área. "relatorio" é o nome do tipo quando aparece junto com os das outras áreas.
export const CUSTOS = {
  animal: [
    { id: "racao", nome: "Ração", relatorio: "Ração" },
    { id: "remedio", nome: "Remédio", relatorio: "Remédio dos animais" },
    { id: "outro", nome: "Outro", relatorio: "Outros dos animais" },
  ],
  plantacao: [
    { id: "adubo", nome: "Adubo", relatorio: "Adubo" },
    { id: "outro", nome: "Outro", relatorio: "Outros das plantações" },
  ],
  // Nos gastos gerais o item e a categoria têm o mesmo id.
  geral: [
    { id: "combustivel", nome: "Combustível", relatorio: "Combustível" },
    { id: "remedio", nome: "Remédios em geral", relatorio: "Remédios em geral" },
    { id: "outro", nome: "Outros", relatorio: "Outros gastos gerais" },
  ],
};
export const COMBUSTIVEIS = [
  { id: "diesel", nome: "Diesel" },
  { id: "alcool", nome: "Álcool" },
  { id: "gasolina", nome: "Gasolina" },
];
export const CASEIRO = { id: "caseiro", nome: "Caseiro" };
export const TAMANHO_COMENTARIO = 200;

export const porId = (lista, id) => lista.find((x) => x.id === id);
export const nomeDe = (lista, id) => porId(lista, id)?.nome ?? id;
