// POST /api/conta/sair: apaga o cookie da sessão neste aparelho.
import { json } from "../../_lib/resposta.js";
import { cookieDeSaida } from "../../_lib/sessao.js";

export const onRequestPost = ({ request }) => json({ ok: true }, 200, { "Set-Cookie": cookieDeSaida(request) });
