// SHA-256, comparação em tempo constante e token assinado (HMAC) com a SESSION_KEY.
const paraHex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const bytes = (texto) => new TextEncoder().encode(texto);

export async function sha256Hex(texto) {
  return paraHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(texto))));
}
// Não para no primeiro caractere diferente.
export function iguais(a, b) {
  const ea = bytes(a), eb = bytes(b);
  let dif = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) dif |= (ea[i] || 0) ^ (eb[i] || 0);
  return dif === 0;
}
async function chave(env) {
  return crypto.subtle.importKey("raw", bytes(String(env.SESSION_KEY)), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export async function assinar(env, objeto) {
  const corpo = bytes(JSON.stringify(objeto));
  return b64u(corpo) + "." + b64u(new Uint8Array(await crypto.subtle.sign("HMAC", await chave(env), corpo)));
}
export async function verificar(env, token) {
  try {
    const [c, s, resto] = String(token).split(".");
    if (!c || !s || resto !== undefined) return null;
    const corpo = deB64u(c);
    if (!(await crypto.subtle.verify("HMAC", await chave(env), deB64u(s), corpo))) return null;
    return JSON.parse(new TextDecoder().decode(corpo));
  } catch (e) {
    return null;
  }
}
