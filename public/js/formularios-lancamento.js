// Formulários de custo, venda e contagem. Os tipos vêm de cadastros.js.
import { el } from "./dom.js";
import { enviar } from "./api.js";
import { formulario } from "./formulario.js";
import { numero, data, comentario, escolha } from "./campos.js";
import { CUSTOS, COMBUSTIVEIS, PRODUTOS, porId } from "./cadastros.js";

const lancar = (base) => (valores) => enviar("/api/lancamentos", { ...base, ...valores });

export function formCusto(area, item, depois) {
  const nota = comentario();
  const tipo = escolha("categoria", "Tipo de custo", CUSTOS[area], (id) => nota.obrigatorio(id === "outro"));
  return formulario({
    titulo: "Lançar custo", botao: "Salvar custo", depois, comChave: true,
    campos: [tipo, numero("valor_centavos", "Valor (R$)", 2), data(), nota],
    salvar: lancar({ tipo: "custo", area, item }),
  });
}

// Gastos gerais: o item é o próprio tipo (combustível, remédio ou outro).
export function formGeral(item, depois) {
  const nota = comentario();
  nota.obrigatorio(item === "outro");
  const extras = item === "combustivel" ? [escolha("combustivel", "Combustível", COMBUSTIVEIS), numero("litros_ml", "Quantidade (litros)", 3)] : [];
  return formulario({
    titulo: "Lançar " + (item === "combustivel" ? "combustível" : item === "remedio" ? "remédio" : "outro gasto"),
    botao: "Salvar gasto", depois, comChave: true,
    campos: [...extras, numero("valor_centavos", "Valor total (R$)", 2), data(), nota],
    salvar: lancar({ tipo: "custo", area: "geral", item, categoria: item }),
  });
}

export function formVendaPlantacao(item, depois) {
  return formulario({
    titulo: "Lançar venda", botao: "Salvar venda", depois, comChave: true,
    campos: [numero("peso_g", "Quantidade em kg (opcional)", 3, { opcional: true }), numero("valor_centavos", "Valor total (R$)", 2), data(), comentario()],
    salvar: lancar({ tipo: "venda", area: "plantacao", item }),
  });
}

// Venda de animal ou de produto (ovos, leite): os campos mudam com a escolha.
export function formVendaAnimal(animal, depois) {
  const medidas = {
    animal: { quantidade: numero("quantidade", "Quantidade de animais", 0), peso_g: numero("peso_g", "Peso total (kg)", 3) },
    ovos: { quantidade: numero("quantidade", "Quantidade de ovos (unidades)", 0) },
    leite: { litros_ml: numero("litros_ml", "Quantidade de leite (litros)", 3) },
  };
  const produtos = animal.produtos.map((id) => porId(PRODUTOS, id));
  const caixa = el("div", { class: "pilha" });
  const fixos = [numero("valor_centavos", "Valor total (R$)", 2), data(), comentario()];
  const campos = []; // os que valem para o produto escolhido; a lista é trocada no lugar
  const montar = (id) => {
    const variaveis = Object.values(medidas[id]);
    caixa.replaceChildren(...variaveis.map((c) => c.no));
    campos.splice(0, campos.length, ...(seletor ? [seletor] : []), ...variaveis, ...fixos);
  };
  const seletor = produtos.length > 1 ? escolha("categoria", "O que vendeu", produtos, (id) => montar(id)) : null;
  montar(produtos[0].id);
  return formulario({
    titulo: "Lançar venda", botao: "Salvar venda", depois, campos, comChave: true,
    nos: [...(seletor ? [seletor.no] : []), caixa, ...fixos.map((c) => c.no)],
    salvar: lancar({ tipo: "venda", area: "animal", item: animal.id, categoria: produtos[0].id }),
  });
}

export function formContagem(animal, depois) {
  return formulario({
    titulo: "Lançar contagem", botao: "Salvar contagem", salvo: "Contagem salva.", depois,
    campos: [numero("quantidade", "Quantos animais há", 0), data()],
    salvar: (v) => enviar("/api/contagens", { animal, ...v }),
  });
}
