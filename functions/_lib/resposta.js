// Respostas JSON padrão e leitura segura do corpo do pedido.
const BASE = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function json(dados, status = 200, extra = {}) {
  return new Response(JSON.stringify(dados), { status, headers: { ...BASE, ...extra } });
}
export const erro = (status, codigo, extra = {}) => json({ error: codigo }, status, extra);

// Corpo JSON de até 8 KB. Devolve { corpo } ou { negado }.
export async function lerJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) return { negado: erro(415, "content_type") };
  try {
    const texto = await request.text();
    if (texto.length > 8192) return { negado: erro(413, "grande_demais") };
    const corpo = JSON.parse(texto);
    if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return { negado: erro(400, "json_invalido") };
    return { corpo };
  } catch (e) {
    return { negado: erro(400, "json_invalido") };
  }
}
