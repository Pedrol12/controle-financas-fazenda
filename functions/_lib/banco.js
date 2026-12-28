// Consultas ao D1 (sempre com bind). Lançamentos cancelados nunca voltam.

// Preço por litro do combustível, calculado aqui para a tela não fazer conta.
export const paraTela = (l) => ({ ...l, preco_litro_centavos: l.area === "geral" && l.litros_ml ? Math.round((l.valor_centavos * 1000) / l.litros_ml) : null });
const ORDEM = " ORDER BY data DESC, criado_em DESC, id DESC";
const COLUNAS = "id, tipo, area, item, categoria, valor_centavos, quantidade, peso_g, litros_ml, combustivel, comentario, data, criado_em";

export async function lancamentosDoIntervalo(env, de, ate) {
  const r = await env.DB.prepare("SELECT " + COLUNAS + " FROM lancamentos WHERE data >= ? AND data <= ? AND cancelado_em IS NULL" + ORDEM).bind(de, ate).all();
  return r.results;
}
export async function lancamentosDoItem(env, area, item, limite) {
  const r = await env.DB.prepare("SELECT " + COLUNAS + " FROM lancamentos WHERE area = ? AND item = ? AND cancelado_em IS NULL" + ORDEM + " LIMIT ?").bind(area, item, limite).all();
  return r.results;
}
// Ovos e leite não entram: só a venda de animais diminui a quantidade.
export async function dadosDaQuantidade(env, animal) {
  const [contagens, vendas] = await env.DB.batch([
    env.DB.prepare("SELECT id, quantidade, data, criado_em FROM contagens WHERE animal = ?").bind(animal),
    env.DB.prepare("SELECT quantidade, data, criado_em FROM lancamentos WHERE area = 'animal' AND item = ? AND tipo = 'venda' AND categoria = 'animal' AND cancelado_em IS NULL").bind(animal),
  ]);
  return { contagens: contagens.results, vendas: vendas.results };
}
// Chave de envio repetida não insere outra linha: devolve a que já estava gravada (lancamento null se ela foi cancelada).
export async function inserirLancamento(env, d) {
  const colunas = ["tipo", "area", "item", "categoria", "valor_centavos", "quantidade", "peso_g", "litros_ml", "combustivel", "comentario", "data", "chave_envio"];
  const r = await env.DB
    .prepare("INSERT INTO lancamentos (" + colunas.join(", ") + ", criado_em) VALUES (" + "?, ".repeat(colunas.length) + "?) ON CONFLICT (chave_envio) DO NOTHING")
    .bind(...colunas.map((c) => d[c]), Date.now()).run();
  const lancamento = await env.DB.prepare("SELECT " + COLUNAS + " FROM lancamentos WHERE chave_envio = ? AND cancelado_em IS NULL").bind(d.chave_envio).first();
  return { novo: r.meta.changes > 0, lancamento };
}
export async function valoresDoCaseiro(env) {
  const r = await env.DB.prepare("SELECT a_partir_mes, valor_centavos FROM caseiro_valores ORDER BY a_partir_mes").all();
  return r.results;
}
