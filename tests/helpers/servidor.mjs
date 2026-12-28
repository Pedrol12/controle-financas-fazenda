// Sobe `wrangler pages dev` para os testes, com um banco D1 novo numa pasta temporária (nunca o do `npm run dev`).
// A pasta tem o seu wrangler.toml e o seu .dev.vars; public/, functions/ e migrations/ entram como atalhos.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, symlinkSync, rmdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import net from "node:net";

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SENHA = "senha-de-teste";
const ATALHOS = ["public", "functions", "migrations"];
const ambiente = () => ({ ...process.env, WRANGLER_SEND_METRICS: "false", NO_COLOR: "1", CI: "1" });
// O wrangler é chamado direto pelo Node (sem shell), o que funciona igual em qualquer sistema.
const BIN = join(RAIZ, "node_modules", "wrangler", "bin", "wrangler.js");
const wrangler = (args, app) => spawn(process.execPath, [BIN, ...args], { cwd: app, windowsHide: true, env: ambiente(), detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });

function executar(args, app) {
  return new Promise((resolve, reject) => {
    const f = wrangler(args, app);
    let saida = "";
    f.stdout.on("data", (d) => (saida += d)); f.stderr.on("data", (d) => (saida += d));
    f.on("close", (c) => (c === 0 ? resolve(saida) : reject(new Error("wrangler " + args.join(" ") + "\n" + saida))));
  });
}
function encerrar(proc) {
  if (process.platform === "win32") spawnSync("taskkill", ["/T", "/F", "/PID", String(proc.pid)], { windowsHide: true });
  else { try { process.kill(-proc.pid, "SIGKILL"); } catch {} }
}
const portaLivre = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once("error", reject);
  s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
function apagar(pasta) {
  for (const n of ATALHOS) { try { rmdirSync(join(pasta, "app", n)); } catch {} } // primeiro os atalhos, para não seguir para o projeto
  try { rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}

// vars: sobrescreve variáveis do .dev.vars de teste (null remove).
export async function iniciarServidor({ vars = {} } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), "fazenda-teste-"));
  const app = join(pasta, "app"), estado = join(pasta, "estado");
  let proc = null, log = "";
  const parar = async () => {
    if (proc) { encerrar(proc); await new Promise((r) => setTimeout(r, 800)); }
    apagar(pasta);
  };
  try {
    mkdirSync(app);
    writeFileSync(join(app, "wrangler.toml"), readFileSync(join(RAIZ, "wrangler.toml"), "utf8").replace("COLOCAR_DEPOIS", "banco-de-teste"));
    const tudo = { SENHA_FAZENDA: SENHA, SESSION_KEY: "chave-de-teste", ...vars };
    writeFileSync(join(app, ".dev.vars"), Object.entries(tudo).filter(([, v]) => v !== null).map(([k, v]) => k + "=" + v).join("\n") + "\n");
    for (const n of ATALHOS) symlinkSync(join(RAIZ, n), join(app, n), "junction");
    await executar(["d1", "migrations", "apply", "DB", "--local", "--persist-to", estado], app);

    const porta = await portaLivre(), inspetor = await portaLivre();
    proc = wrangler(["pages", "dev", "--port", String(porta), "--ip", "127.0.0.1", "--inspector-port", String(inspetor), "--persist-to", estado, "--show-interactive-dev-session=false"], app);
    proc.stdout.on("data", (d) => (log += d)); proc.stderr.on("data", (d) => (log += d));
    let saiu = false; proc.on("exit", () => (saiu = true));
    const url = "http://127.0.0.1:" + porta, limite = Date.now() + 120000;
    for (;;) {
      if (saiu || Date.now() > limite) throw new Error("o servidor de teste não subiu:\n" + log);
      try { if ((await fetch(url + "/api/conta/eu")).status === 401) break; } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }
    const dir = join(estado, "v3", "d1", "miniflare-D1DatabaseObject");
    const arquivo = join(dir, readdirSync(dir).find((n) => n.endsWith(".sqlite") && n !== "metadata.sqlite"));
    // Roda SQL direto no banco de teste e devolve as linhas.
    const sql = (texto, ...params) => {
      const db = new DatabaseSync(arquivo);
      db.exec("PRAGMA busy_timeout = 15000");
      try { return db.prepare(texto).all(...params).map((l) => ({ ...l })); } finally { db.close(); }
    };
    return { url, sql, parar, log: () => log };
  } catch (e) {
    await parar();
    throw e;
  }
}
