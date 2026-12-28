// `npm run dev`: aplica as migrações no banco LOCAL e abre o sistema em http://localhost:8820. Nunca usa --remote.
// Os dados ficam em .wrangler/estado-local e continuam lá entre um reinício e outro.
import { spawnSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { sqlDoCaseiroInicial } from "./caseiro-inicial.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const porta = Number(process.env.PORT || 8820);
const arquivoVars = join(raiz, ".dev.vars");
if (!existsSync(arquivoVars)) {
  console.error("Falta o arquivo .dev.vars. Copie o .dev.vars.example para .dev.vars e defina a senha.");
  process.exit(1);
}

const ambiente = { ...process.env, WRANGLER_SEND_METRICS: "false" };
const opcoes = { cwd: raiz, shell: true, stdio: "inherit" };
const banco = "--local --persist-to .wrangler/estado-local";
function d1(comando) {
  const r = spawnSync("npx wrangler d1 " + comando, { ...opcoes, env: { ...ambiente, CI: "1" } });
  if (r.status !== 0) process.exit(r.status || 1);
}
d1("migrations apply DB " + banco);
const sql = sqlDoCaseiroInicial(readFileSync(arquivoVars, "utf8"));
if (sql) d1("execute DB " + banco + ' --command "' + sql + '"');

console.log("\nSistema: http://localhost:" + porta + "  (a senha é a SENHA_FAZENDA do .dev.vars)\n");
const p = spawn("npx wrangler pages dev --port " + porta + " --ip 127.0.0.1 --persist-to .wrangler/estado-local --show-interactive-dev-session=false", { ...opcoes, env: ambiente });
p.on("exit", (c) => process.exit(c || 0));
