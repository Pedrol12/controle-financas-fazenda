// Cliente HTTP de teste que guarda o cookie da sessão, como um navegador.
import { SENHA } from "./servidor.mjs";

export class Cliente {
  constructor(base, ip = "203.0.113.1") { this.base = base; this.ip = ip; this.cookie = ""; }
  async pedir(caminho, { metodo = "GET", corpo, cabecalhos = {} } = {}) {
    const h = { "CF-Connecting-IP": this.ip, ...cabecalhos };
    if (this.cookie) h.Cookie = this.cookie;
    if (corpo !== undefined) h["Content-Type"] ||= "application/json";
    const r = await fetch(this.base + caminho, { method: metodo, headers: h, body: corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo) });
    const novo = r.headers.getSetCookie()[0];
    if (novo) this.cookie = novo.split(";")[0];
    return { status: r.status, json: await r.json().catch(() => null), setCookie: novo || "" };
  }
  get(caminho) { return this.pedir(caminho); }
  post(caminho, corpo = {}, cabecalhos) { return this.pedir(caminho, { metodo: "POST", corpo, cabecalhos }); }
}
export async function entrar(srv) {
  const c = new Cliente(srv.url);
  const r = await c.post("/api/conta/entrar", { senha: SENHA });
  if (r.status !== 200) throw new Error("não entrou: " + r.status);
  return c;
}
