// Quantidade atual de um animal = última contagem menos os animais vendidos depois dela.
// contagens: { id, quantidade, data, criado_em }; vendas: { quantidade, data, criado_em } (só de animais, sem as canceladas).
export function quantidadeAtual(contagens, vendas) {
  const ordem = (a, b) => a.data.localeCompare(b.data) || a.criado_em - b.criado_em || a.id - b.id;
  const ultima = [...contagens].sort(ordem).at(-1);
  if (!ultima) return { informada: false, quantidade: null, contada_em: null, recontar: false };
  const vendidos = vendas
    .filter((v) => v.data > ultima.data || (v.data === ultima.data && v.criado_em > ultima.criado_em))
    .reduce((s, v) => s + v.quantidade, 0);
  const resto = ultima.quantidade - vendidos;
  return { informada: true, quantidade: Math.max(0, resto), contada_em: ultima.data, recontar: resto < 0 };
}
