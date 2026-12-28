// Conversa com o servidor e traduz os códigos de erro para frases.
const MENSAGENS = {
  senha_errada: "Senha errada.",
  senha_invalida: "Digite a senha.",
  muitas_tentativas: "Muitas tentativas. Espere 15 minutos e tente de novo.",
  login_indisponivel: "A senha ainda não foi configurada no servidor.",
  nao_autorizado: "Entre com a senha de novo.",
  valor_invalido: "Valor inválido. Use um valor maior que zero, como 1.234,56.",
  quantidade_invalida: "Quantidade inválida. Use um número inteiro.",
  peso_invalido: "Peso inválido. Use um número maior que zero.",
  litros_invalidos: "Litros inválidos. Use um número maior que zero.",
  combustivel_invalido: "Escolha o combustível.",
  categoria_invalida: "Escolha o tipo.",
  produto_invalido: "Esse produto não é vendido por este animal.",
  chave_invalida: "Não deu para enviar. Recarregue a página e tente de novo.",
  valor_caseiro_invalido: "Valor inválido. Use zero ou mais, como 1.234,56.",
  comentario_obrigatorio: "Escreva um comentário: ele é obrigatório no tipo Outro.",
  comentario_longo: "O comentário está grande demais.",
  data_invalida: "Data inválida.",
  data_futura: "A data não pode ser no futuro.",
  mes_invalido: "Mês inválido.",
  envio_cancelado: "Esse lançamento já tinha sido salvo e foi cancelado. Para lançar de novo, recarregue a página.",
  nao_encontrado: "Esse lançamento já foi cancelado.",
  sem_conexao: "Sem conexão. Confira a internet e tente de novo.",
};
export const mensagem = (codigo) => MENSAGENS[codigo] || "Não deu certo. Tente de novo.";

let aoPerderSessao = () => {};
export const quandoPerderSessao = (acao) => { aoPerderSessao = acao; };

async function pedir(caminho, corpo) {
  let resposta, dados;
  try {
    resposta = await fetch(caminho, corpo === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    dados = await resposta.json();
  } catch (e) {
    throw new Error(mensagem("sem_conexao"));
  }
  if (resposta.ok) return dados;
  if (dados.error === "nao_autorizado") aoPerderSessao();
  throw new Error(mensagem(dados.error));
}
export const buscar = (caminho) => pedir(caminho);
export const enviar = (caminho, corpo) => pedir(caminho, corpo);
