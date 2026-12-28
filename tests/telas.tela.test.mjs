// Telas no celular (360) e no PC (1440), usando o Edge instalado: entrar, lançar, ver o faturamento e nada de rolagem lateral.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { iniciarServidor, SENHA } from "./helpers/servidor.mjs";
import { hojeBrasil } from "../functions/_lib/tempo.js";

let nav;
before(async () => { nav = await chromium.launch({ channel: "msedge", headless: true }); });
after(async () => { await nav?.close(); });

const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const texto = async (alvo) => (await alvo.innerText()).replace(/\u00a0/g, " ");

for (const [largura, altura] of [[360, 740], [1440, 900]]) {
  test("uso completo em " + largura + " px", async () => {
    const srv = await iniciarServidor();
    const ctx = await nav.newContext({ viewport: { width: largura, height: altura } });
    try {
      srv.sql("UPDATE caseiro_valores SET valor_centavos = 310000");
      const p = await ctx.newPage();
      const problemas = [];
      p.on("pageerror", (e) => problemas.push(e.message));
      p.on("console", (m) => { if (m.type() === "error" && !/401/.test(m.text())) problemas.push(m.text()); });
      await p.goto(srv.url);

      await p.fill("input[name=senha]", "errada");
      await p.click("text=Entrar");
      await p.getByText("Senha errada.").waitFor();
      await p.fill("input[name=senha]", SENHA);
      await p.click("text=Entrar");
      await p.getByRole("heading", { name: "Faturamento" }).waitFor();

      const form = (titulo) => p.locator("form", { has: p.getByRole("heading", { name: titulo }) });
      const salvar = async (titulo) => {
        await form(titulo).locator("button[type=submit]").click();
        await form(titulo).getByRole("status").waitFor();
        assert.ok(await semRolagem(p), "rolagem depois de " + titulo);
      };

      // custo e venda de 10 porcos
      await p.goto(srv.url + "/#animais/porco");
      await p.getByRole("button", { name: "Lançar contagem" }).click();
      await form("Lançar contagem").getByLabel("Quantos animais há").fill("25");
      await salvar("Lançar contagem");
      await p.getByRole("button", { name: "Lançar custo" }).click();
      const custo = form("Lançar custo");
      await custo.getByLabel("Valor (R$)").fill("500.00");
      await custo.locator("button[type=submit]").click();
      await custo.getByRole("alert").waitFor();
      assert.equal(await custo.getByLabel("Valor (R$)").inputValue(), "500.00", "o erro não apaga o que foi digitado");
      await custo.getByLabel("Valor (R$)").fill("500,00");
      await salvar("Lançar custo");
      await p.getByRole("button", { name: "Lançar venda" }).click();
      const venda = form("Lançar venda");
      await venda.getByLabel("Quantidade de animais").fill("10");
      await venda.getByLabel("Peso total (kg)").fill("950,5");
      await venda.getByLabel("Valor total (R$)").fill("10.000,00");
      await salvar("Lançar venda");
      await p.getByText("10 animais · 950,5 kg").waitFor();
      await p.locator("#quantidade-atual", { hasText: /^15$/ }).waitFor();

      // venda de ovos
      await p.goto(srv.url + "/#animais/galinha");
      await p.getByRole("button", { name: "Lançar venda" }).click();
      await form("Lançar venda").getByText("Ovos", { exact: true }).click();
      await form("Lançar venda").getByLabel("Quantidade de ovos (unidades)").fill("120");
      await form("Lançar venda").getByLabel("Valor total (R$)").fill("90,00");
      await salvar("Lançar venda");
      await p.getByText("120 ovos").waitFor();

      // diesel
      await p.goto(srv.url + "/#custos/combustivel");
      await form("Lançar combustível").getByLabel("Quantidade (litros)").fill("50");
      await form("Lançar combustível").getByLabel("Valor total (R$)").fill("300,00");
      await salvar("Lançar combustível");
      await p.getByText("50 L de diesel").waitFor();

      // cancelar pede confirmação na própria página
      await p.goto(srv.url + "/#custos/remedio");
      await form("Lançar remédio").getByLabel("Valor total (R$)").fill("12,34");
      await salvar("Lançar remédio");
      await p.getByRole("button", { name: "Cancelar lançamento" }).click();
      await p.getByRole("button", { name: "Sim, cancelar" }).click();
      await p.getByText("Nenhum lançamento ainda.").waitFor();

      await p.goto(srv.url + "/#faturamento");
      await p.getByText(/Lucro de/).waitFor();
      const resumo = await texto(p.locator(".resultado"));
      assert.match(resumo, /Lucro de R\$ 6\.190,00/);
      assert.match(resumo, /R\$ 10\.090,00/);
      assert.match(resumo, /R\$ 3\.900,00/);
      assert.match(await texto(p.locator('[data-parte="animal:galinha"]')), /Venda de ovos: R\$ 90,00/);

      const telas = [["faturamento", "Faturamento"], ["animais/vaca", "Vacas"], ["plantacoes/abacaxi", "Abacaxi"], ["custos/caseiro", "Caseiro"], ["custos/combustivel", "Lançar combustível"], ["relatorios", "Gastos por tipo"]];
      for (const [rota, titulo] of telas) {
        await p.goto(srv.url + "/#" + rota);
        await p.getByRole("heading", { name: titulo, exact: true }).first().waitFor();
        for (const nome of ["Lançar contagem", "Lançar venda"]) {
          const botao = p.getByRole("button", { name: nome });
          if (await botao.count()) await botao.first().click();
        }
        assert.ok(await semRolagem(p), "rolagem lateral em " + rota);
        const menu = await p.locator(".menu a").evaluateAll((els) => els.map((e) => ({ letra: parseFloat(getComputedStyle(e).fontSize), cabe: e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth })));
        assert.ok(menu.every((m) => m.letra >= 14 && m.cabe), "menu-com-letra-pequena: " + JSON.stringify(menu));
        const baixos = await p.locator("button:visible, .opcoes > a:visible, .menu a:visible").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 48).map((e) => e.textContent));
        assert.deepEqual(baixos, [], "botões com menos de 48 px em " + rota);
      }
      // relatório filtrado e mudança do caseiro pela tela
      await p.goto(srv.url + "/#relatorios");
      await p.getByRole("button", { name: "3 meses" }).click();
      await p.getByLabel("Ver").selectOption("animal:porco");
      await p.getByText(/Lucro de R\$\s9\.500,00/).waitFor();
      await p.goto(srv.url + "/#custos/caseiro");
      await form("Mudar o valor").getByLabel("Valor por mês (R$)").fill("3.200,00");
      await salvar("Mudar o valor");
      await p.locator("#caseiro-atual", { hasText: "3.200,00" }).waitFor();

      assert.deepEqual(problemas, []);
      await p.getByRole("button", { name: "Sair" }).click();
      await p.locator("input[name=senha]").waitFor();
      await p.reload();
      await p.locator("input[name=senha]").waitFor();
    } finally {
      await ctx.close();
      await srv.parar();
    }
  });
}

async function abrirLogado(antes) {
  const srv = await iniciarServidor();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 } });
  const p = await ctx.newPage();
  await antes?.(p);
  await p.goto(srv.url);
  await p.fill("input[name=senha]", SENHA);
  await p.click("text=Entrar");
  await p.getByRole("heading", { name: "Faturamento" }).waitFor();
  return { srv, p, fechar: async () => { await ctx.close(); await srv.parar(); } };
}

test("lancamento-duplicado-com-sinal-fraco: resposta perdida depois de gravar, tentar de novo não duplica", async () => {
  const { srv, p, fechar } = await abrirLogado();
  try {
    let perder = true;
    await p.route("**/api/lancamentos", async (rota) => {
      if (rota.request().method() !== "POST" || !perder) return rota.continue();
      perder = false;
      await rota.fetch(); // o servidor grava
      await rota.abort(); // e a resposta não chega
    });
    await p.goto(srv.url + "/#custos/remedio");
    const form = p.locator("main form");
    const contar = () => srv.sql("SELECT COUNT(*) AS n FROM lancamentos")[0].n;
    await form.getByLabel("Valor total (R$)").fill("45,00");
    await form.locator("button[type=submit]").click();
    await form.getByText("Sem conexão.").waitFor();
    assert.equal(contar(), 1);
    await form.locator("button[type=submit]").click();
    await form.getByRole("status").waitFor();
    assert.equal(contar(), 1);
    // depois de salvar, um lançamento igual é um lançamento novo
    await form.getByLabel("Valor total (R$)").fill("45,00");
    await form.locator("button[type=submit]").click();
    await form.getByRole("status").waitFor();
    assert.equal(contar(), 2);
  } finally { await fechar(); }
});

test("data-do-formulario-ficava-no-dia-anterior: virou o dia sem mexer na data, grava hoje", async () => {
  const agora = new Date();
  const ontem = new Date(agora.getTime() - 86400000);
  const { srv, p, fechar } = await abrirLogado((pagina) => pagina.clock.setFixedTime(ontem));
  try {
    await p.goto(srv.url + "/#custos/remedio");
    const form = p.locator("main form");
    const campo = form.getByLabel("Data");
    assert.equal(await campo.inputValue(), hojeBrasil(ontem.getTime()));
    await p.clock.setFixedTime(agora);
    await form.getByLabel("Valor total (R$)").fill("10,00");
    await form.locator("button[type=submit]").click();
    await form.getByRole("status").waitFor();
    assert.equal(srv.sql("SELECT data FROM lancamentos")[0].data, hojeBrasil(agora.getTime()));
    // data escolhida pela pessoa não é trocada
    await campo.fill("2025-01-15");
    await form.getByLabel("Valor total (R$)").fill("11,00");
    await form.locator("button[type=submit]").click();
    await form.getByRole("status").waitFor();
    assert.equal(srv.sql("SELECT data FROM lancamentos WHERE valor_centavos = 1100")[0].data, "2025-01-15");
  } finally { await fechar(); }
});

test("caseiro-zero-era-recusado: a tela aceita mudar o caseiro para zero", async () => {
  const { srv, p, fechar } = await abrirLogado();
  try {
    srv.sql("UPDATE caseiro_valores SET valor_centavos = 310000");
    await p.goto(srv.url + "/#custos/caseiro");
    const form = p.locator("main form");
    await form.getByLabel("Valor por mês (R$)").fill("0");
    await form.locator("button[type=submit]").click();
    await form.getByRole("status").waitFor();
    await p.locator("#caseiro-atual", { hasText: "0,00" }).waitFor();
    assert.equal(srv.sql("SELECT valor_centavos AS v FROM caseiro_valores")[0].v, 0);
  } finally { await fechar(); }
});
