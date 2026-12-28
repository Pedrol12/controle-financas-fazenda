# Controle de finanças da fazenda

Sistema web para lançar os custos e as vendas de uma fazenda e ver se o mês deu lucro. Foi pensado para ser usado no celular, no campo, e também funciona no computador. O acesso é feito com uma única senha.

O sistema roda no computador (localhost) ou publicado na Cloudflare.

## As cinco telas

1. **Faturamento** (tela inicial): escolhe o mês e mostra quanto entrou, quanto gastou e uma das frases "Falta R$ X para dar lucro", "Empatou" ou "Lucro de R$ X". Abaixo, os valores separados por animal, plantação, caseiro, combustível, remédios em geral e outros gastos.
2. **Animais** (vacas, porcos, cavalos, galinhas e codornas): mostra a quantidade atual e permite lançar a contagem, custos (ração, remédio ou outro) e vendas. A venda de animais pede quantidade, peso total e valor. Galinhas e codornas também vendem ovos (em unidades) e as vacas vendem leite (em litros).
3. **Plantações** (milho, abacaxi, tomate e pimenta): custos (adubo ou outro) e vendas, com o peso em kg opcional.
4. **Custos gerais**: caseiro, combustível (diesel, álcool ou gasolina, com litros, valor total e preço por litro), remédios em geral e outros.
5. **Relatórios**: semana, mês ou 3 meses, com anterior e próximo. Dá para ver a fazenda toda, um animal, uma plantação ou uma despesa geral. Mostra vendas, gastos por tipo, resultado e os lançamentos.

O botão Sair, no alto da tela, encerra o acesso naquele aparelho.

Todo lançamento tem data (a de hoje por padrão; se o dia virar com a página aberta, a data não mexida passa a ser a nova) e comentário. O comentário é obrigatório no tipo "outro".

## Regras de cálculo

- **Resultado** = vendas menos todos os gastos, incluindo caseiro e combustível. Quando os gastos são maiores, a diferença é o que falta para dar lucro.
- **Caseiro**: entra sozinho nas contas, sem lançamento.
  - No mês, conta o valor inteiro desde o dia 1º.
  - Na semana, conta por dia (valor do mês dividido pelos dias do mês). Os dias são somados e o arredondamento é feito só no fim.
  - Em 3 meses, soma os três meses inteiros.
  - Mudar o valor vale a partir do mês escolhido e não altera os meses anteriores. O primeiro valor vale a partir do mês da instalação. Mês futuro não conta caseiro.
  - O valor pode ser zero (por exemplo, a partir do mês em que não há mais caseiro).
- **Quantidade atual** = última contagem menos os animais vendidos depois dela. Venda com data posterior à da contagem desconta; venda na mesma data desconta só se foi lançada depois da contagem; venda com data anterior não desconta. Sem contagem, aparece "não informada". Se foi vendido mais do que havia, a venda é aceita, a quantidade aparece como 0 e a tela pede uma nova contagem.
- **Ovos e leite** entram no faturamento e nos relatórios do animal, separados da venda de animais, e não mudam a quantidade de animais.
- **Envio repetido**: cada preenchimento de custo ou venda leva uma chave (`chave_envio`, um UUID gerado pela tela). Se a internet cair depois de o servidor gravar e a pessoa tocar em salvar de novo, o mesmo lançamento é devolvido e não há duplicata. A chave muda depois de salvar ou quando o conteúdo do formulário muda. Se a página for fechada ou trocada antes da resposta, confira a lista antes de lançar de novo.
- **Cancelamento**: nada é apagado. O lançamento cancelado sai das contas e continua guardado no banco. Para corrigir, cancele e lance de novo.
- **Períodos**: semana de segunda a domingo; mês do calendário; "3 meses" é o mês escolhido e os dois anteriores. Fuso America/Sao_Paulo. Não é aceita data futura.
- **Números**: dinheiro é guardado em centavos, peso em gramas e litros em mililitros, sempre inteiros. Na tela se digita no formato brasileiro (1.234,56).

## Tecnologias

- HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
- Cloudflare Pages Functions (API) e Cloudflare D1 (banco SQLite).
- Wrangler para rodar no computador.
- Testes com o executor do Node (`node --test`) e Playwright (`playwright-core`).
- Fonte Inter, incluída no projeto com a licença em `public/fonts/LICENCA-OFL.txt`.

## Pastas

```
.
├── public/                     o que vai para o navegador
│   ├── index.html              página única
│   ├── _headers                cabeçalhos de segurança
│   ├── css/                    base.css (cores, botões, campos) e telas.css (disposição)
│   ├── fonts/                  fonte Inter e licença
│   └── js/
│       ├── cadastros.js        fonte única: animais, plantações, produtos, tipos de custo, combustíveis
│       ├── numeros.js          digitação e exibição de dinheiro, peso e litros
│       ├── datas.js, dom.js, api.js, chave-envio.js
│       ├── campos.js, formulario.js, formularios-lancamento.js
│       ├── lista.js, resumo.js
│       ├── tela-*.js           uma tela (ou parte dela) por arquivo
│       └── app.js              entrada com senha e troca de telas
├── functions/                  a API
│   ├── _middleware.js          exige sessão em /api
│   ├── _lib/                   regras: caseiro, quantidade, totais, períodos, validação, sessão, banco
│   └── api/                    uma rota por arquivo
├── migrations/                 criação do banco, numeradas
├── scripts/                    localhost.mjs (npm run dev) e caseiro-inicial.mjs
├── tests/                      testes e helpers/
├── schema.sql                  esquema completo, só para consulta
├── wrangler.toml               configuração da Cloudflare
└── .dev.vars.example           modelo das variáveis locais
```

## Como rodar no computador

1. Instale o Node.js 22.13 ou mais novo.
2. Na pasta do projeto, instale as dependências:

   ```
   npm install
   ```

3. Copie `.dev.vars.example` para `.dev.vars` (no Git Bash, Linux ou macOS: `cp .dev.vars.example .dev.vars`; no Prompt de Comando: `copy .dev.vars.example .dev.vars`) e troque a senha e a chave de sessão.
4. Inicie:

   ```
   npm run dev
   ```

5. Abra http://localhost:8820 e entre com a senha definida em `SENHA_FAZENDA`.

As migrações do banco local são aplicadas sozinhas. Os dados ficam em `.wrangler/` e continuam lá depois de reiniciar. Para usar outra porta, defina a variável de ambiente `PORT`.

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `SENHA_FAZENDA` | Sim | Senha de acesso. Sem ela ninguém entra. |
| `SESSION_KEY` | Sim | Texto longo e aleatório que assina a sessão. Sem ele ninguém entra. |
| `CASEIRO_INICIAL_CENTAVOS` | Não | Valor mensal inicial do caseiro, em centavos (310000 = R$ 3.100,00). Só vale no `npm run dev`, e só enquanto o caseiro está zerado e nunca foi definido na tela. |

O caseiro começa zerado. O valor também pode ser definido na própria tela, em Custos gerais.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Aplica as migrações locais e abre o sistema em http://localhost:8820 |
| `npm run test:rapido` | Testes das regras e da API |
| `npm test` | Todos os testes, incluindo os de tela |

## Testes

Cada arquivo de teste que precisa de servidor cria um banco novo numa pasta temporária. O banco do `npm run dev` nunca é usado.

- `tests/regras.rapido.test.mjs`: caseiro (mês, semana que cruza dois meses, 3 meses, mudança de valor), quantidade atual, falta, empate e lucro, períodos, digitação de números e conferência do `schema.sql`.
- `tests/api-acesso.rapido.test.mjs`: rotas sem login, sessão, limite de tentativas (inclusive em paralelo), falta de senha, saída e caseiro pela API.
- `tests/api-lancamentos.rapido.test.mjs`: filtros dos relatórios, soma das partes igual ao total, cancelamento, ovos e leite, envio repetido, valores exatos e validações.
- `tests/sessao.rapido.test.mjs`: sessão vencida, troca de senha e cookie `Secure` em https.
- `tests/telas.tela.test.mjs`: uso completo em 360 px e 1440 px (entrar, lançar, cancelar, faturamento, relatório, sem rolagem lateral, botões de 48 px ou mais, menu com letra de 14 px ou mais), resposta perdida ao salvar, virada do dia e caseiro zero.

Os testes de tela usam o Microsoft Edge instalado no computador.

## Banco de dados

| Tabela | Conteúdo |
|---|---|
| `lancamentos` | Custos e vendas: tipo, área, item, categoria, valor em centavos, quantidade, peso em gramas, litros em mililitros, combustível, comentário, data, criação, cancelamento e `chave_envio` (única). |
| `contagens` | Contagens de animais: animal, quantidade, data e criação. |
| `caseiro_valores` | Valor mensal do caseiro, o mês a partir do qual vale e se foi definido na tela (`escolhido`). |
| `tentativas` | Tentativas de login erradas, com o IP guardado só como hash. |

## Rotas da API

Todas respondem em JSON. Menos a de entrada, todas exigem sessão.

| Método | Caminho | O que faz |
|---|---|---|
| POST | `/api/conta/entrar` | Recebe `{ senha }` e abre a sessão. |
| GET | `/api/conta/eu` | Diz se a sessão é válida. |
| POST | `/api/conta/sair` | Apaga o cookie da sessão neste aparelho. |
| GET | `/api/faturamento?mes=AAAA-MM` | Totais do mês e valores por parte. |
| GET | `/api/relatorios?periodo=&ref=&filtro=` | `periodo`: `semana`, `mes` ou `trimestre`; `ref`: data AAAA-MM-DD; `filtro`: `tudo` ou `area:item` (ex.: `animal:porco`, `geral:caseiro`). |
| GET | `/api/lancamentos?area=&item=` | Lançamentos de um item; em animais, traz também a quantidade atual. |
| POST | `/api/lancamentos` | Grava um custo ou uma venda. Exige `chave_envio`; responde 201 quando grava e 200 com o lançamento já existente quando a chave se repete (409 se ele já foi cancelado). |
| POST | `/api/lancamentos/cancelar` | Recebe `{ id }` e cancela. |
| POST | `/api/contagens` | Grava uma contagem de animais. |
| GET | `/api/caseiro` | Valor atual e histórico do caseiro. |
| POST | `/api/caseiro` | Recebe `{ mes, valor_centavos }`. |

## Como acrescentar um animal, uma plantação ou um tipo de custo

Tudo fica em `public/js/cadastros.js`, usado pela tela e pelo servidor.

- **Animal**: nova linha em `ANIMAIS`, com `id`, `nome` e `produtos` (`animal`, `ovos`, `leite`).
- **Plantação**: nova linha em `PLANTACOES`, com `id` e `nome`.
- **Tipo de custo**: nova linha em `CUSTOS.animal` ou `CUSTOS.plantacao`, com `id`, `nome` e `relatorio` (nome que aparece nos relatórios).
- **Combustível**: nova linha em `COMBUSTIVEIS`.

O `id` é gravado no banco: não mude um que já foi usado. O `nome` pode mudar. Um tipo novo em `CUSTOS.geral` também aparece como aba em Custos gerais, mas o título do formulário em `public/js/formularios-lancamento.js` precisa ser ajustado.

## Segurança

- Uma senha, guardada em variável de ambiente e comparada em tempo constante.
- Sem as variáveis de acesso, o login é recusado.
- Depois de 5 senhas erradas, o mesmo IP fica 15 minutos sem poder tentar.
- Sessão em cookie assinado, `HttpOnly` e `SameSite=Strict`, válida por 30 dias. Trocar a senha encerra as sessões.
- O botão Sair apaga o cookie do aparelho. Uma cópia do cookie feita antes continuaria valendo até vencer; para encerrar tudo, troque a senha.
- Todas as rotas da API, menos a de entrada, exigem sessão; escrita vinda de outro site é recusada.
- O servidor valida tudo o que recebe e as consultas usam parâmetros.
- O texto digitado é mostrado só como texto, e a política de segurança de conteúdo não permite scripts de fora nem no meio da página.
- O arquivo `.dev.vars` não vai para o repositório.

## Como publicar na Cloudflare

Os dados do computador e os do sistema publicado ficam em bancos separados.

1. `npx wrangler login`
2. `npx wrangler d1 create controle-financas-fazenda-db` e copie o `database_id` para o `wrangler.toml` (mantenha o `preview_database_id`, que identifica o banco local).
3. `npx wrangler d1 migrations apply DB --remote`
4. `npx wrangler pages project create controle-financas-fazenda`
5. `npx wrangler pages secret put SENHA_FAZENDA` e `npx wrangler pages secret put SESSION_KEY`. Publicado, o sistema fica aberto a qualquer pessoa na internet: use uma senha longa (uma frase com pelo menos 16 caracteres, que não seja usada em outro lugar) e uma `SESSION_KEY` aleatória com 32 caracteres ou mais.
6. `npx wrangler pages deploy`
7. Entre no sistema e defina o valor do caseiro em Custos gerais.
