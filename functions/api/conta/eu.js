// GET /api/conta/eu: a tela usa para saber se já entrou (a sessão é conferida no _middleware).
import { json } from "../../_lib/resposta.js";

export const onRequestGet = () => json({ ok: true });
