# Protem

**Plataforma Web de Empréstimos.** *PROTEM: Plataforma Web para Gerenciamento de Empréstimos de Itens em Instituições Acadêmicas.*

Alunos e professores pedem itens (equipamentos e materiais) pelo catálogo, e o responsável pelo acervo aprova, registra a retirada e a devolução pelo QR code de cada item. Projeto Integrador do curso de Programador Full Stack (SENAI Macapá).

> **Versão de demonstração.** Roda inteira no navegador (Angular 21 + Tailwind 4), sem back-end: os dados ficam salvos no próprio navegador.

> O projeto se chamava **Nexus**. Alguns nomes técnicos ainda guardam o nome antigo, como o prefixo `NX-` dos códigos de patrimônio e QR.

## Como rodar

Basta ter o [Node.js](https://nodejs.org/) LTS (testado com 24 e 26).

```bash
cd frontend
npm install
npm start
```

Acesse **<http://localhost:4200>** (ou use `npm run dev` para abrir em <http://localhost:3000>).

Também dá para rodar da raiz do repositório: `npm install` (instala o front-end) e `npm start`.

## Build estático (para abrir por um link)

```bash
cd frontend
npm run build
npm run servir
```

`npm run build` gera `frontend/dist/app/browser`, que funciona em qualquer servidor estático com fallback para `index.html` nas rotas internas. `npm run servir` serve essa pasta em <http://localhost:4300> só com o Node, para testar.

- **Vercel (sem GitHub):** [frontend/vercel.json](frontend/vercel.json) já tem o build, a pasta de saída e o fallback. Dentro de `frontend`: `npx vercel login` uma vez e depois `npx vercel deploy --prod`. O [.vercelignore](frontend/.vercelignore) deixa de fora `node_modules`, `dist` e `.angular`; a Vercel instala e faz o build.
- **Netlify e similares:** o arquivo `public/_redirects` vai junto no build.
- O app precisa ficar na raiz do domínio (`<base href="/">`).

## Usando a aplicação

O endereço `/` abre a landing page, com o "Como funciona" e o botão "Acessar plataforma"; o login fica em `/login`.

Na tela de login, o bloco **"Acesso rápido de demonstração"** entra com um clique. Todas as contas usam a senha `123456`.

| Perfil | Conta | O que faz |
|--------|-------|-----------|
| Aluno | camila@example.com | Vê o catálogo, pede itens, acompanha os empréstimos. Começa sem histórico |
| Professor | gustavo@example.com | Igual ao aluno. Começa sem histórico |
| Responsável | enzo@example.com | Painel de gestão: aprova pedidos e contas, suspende ou bloqueia contas, registra retiradas e devoluções, cadastra itens, vê histórico, relatórios e auditoria |

### Ciclo de um empréstimo

1. **Aluno** → *Catálogo* → escolhe um item → *Pedir emprestado* → escolhe a data de devolução (limitada pelo prazo da categoria).
2. **Responsável** → *Pedidos* → *Aprovar*. O item fica **reservado** e precisa ser retirado no mesmo dia. Quem pediu recebe um **código de retirada** (em *Meus empréstimos* e *Meus códigos*); o responsável não vê esse código.
3. **Responsável** → *Leitor de QR code*. Escanear o QR do item leva à confirmação da retirada, que pede o código que a pessoa mostra em *Meus códigos*. O código vale uma vez, até o fim do dia. No pedido aprovado do seed (persona Igor), o código é `K7PM4X`.

   > **Nesta demonstração, qualquer código no formato certo passa** (6 letras ou números, sem 0, O, 1, I e L), na retirada e na devolução. Assim a apresentação não trava num dígito errado.
4. Na devolução, o mesmo leitor leva à tela *Registrar devolução*. Ali dá para marcar **"Voltou com avaria"**, e o item vai para *Manutenção*.
5. Em *Manutenção*, o item passa pelo técnico: **Enviar para o técnico** → o laudo chega em até 24 h (na demonstração, avance o relógio) → com o laudo **"arrumado"** o responsável marca como consertado (ou encaminha); com **"sem conserto"** só resta encaminhar. Antes do laudo, Consertado e Encaminhar ficam esmaecidos. O técnico não tem conta: o laudo é simulado (item *quebrado* volta sem conserto; os outros voltam arrumados). Tudo vai para o histórico do item e a auditoria.

### Painel de demonstração (relógio)

O botão escuro no canto inferior direito abre o **modo demonstração**:

- **+1 hora / +1 dia / +3 dias:** avança o relógio do sistema e dispara as rotinas automáticas, como pedidos aprovados que expiram, atrasos, bloqueios e lembretes.
- **Entrar como:** troca de usuário sem fazer login. Em cima ficam os 3 perfis do login; embaixo, as **10 personas**, cada uma com uma linha dizendo o que ela mostra.
- **Reiniciar dados de demonstração:** volta tudo ao estado inicial.
- Os dados ficam salvos **neste navegador**: outro navegador ou outro computador começa do zero.
- **Várias abas** do mesmo navegador compartilham os dados: o que se faz em uma aparece na outra. Cada aba mantém o próprio usuário, então dá para deixar o aluno numa aba e o responsável em outra. Ao recarregar, a aba entra com o último usuário usado.

Os dados de demonstração usam datas relativas ao relógio, então nunca ficam velhos. Além dos 3 perfis do login (sem histórico), há 10 alunos fictícios com comportamentos diferentes:

| Persona | O que mostra |
|---|---|
| Ana Beatriz Moura | Pontual e exemplar; empréstimo que vence amanhã |
| Bruno Teixeira Lima | Atrasos recorrentes; está com um notebook atrasado e a conta bloqueada |
| Carla Nogueira Prado | Devolveu a parafusadeira com avaria (item em manutenção) |
| Davi Ramos Quintela | Pedido recusado com motivo |
| Elisa Rocha Fontes | Suspensa pela política rígida depois de devolver com atraso |
| Fábio Mendes Arruda | Pedidos aprovados que expiraram porque ele não retirou |
| Gabriela Sato Ribeiro | Muitos pedidos; no limite de kits de eletrônica, com um pedido que já libera o lembrete |
| Helena Duarte Campos | Suspensa pelo responsável, com motivo |
| Igor Pacheco Leal | Retira hoje com o código `K7PM4X` |
| Diego Alves Barreto | Acabou de se cadastrar; aguarda aprovação |

Todos os dados pessoais são inventados: e-mails em `example.com` (domínio reservado), CPFs com dígito verificador errado de propósito e telefones `(96) 90000-0XXX`.

### Contas, histórico, relatórios e auditoria (responsável)

- **Suspender, bloquear e reativar:** em *Usuários* › pessoa. Cada ação pede confirmação e motivo. A suspensão tem número de dias e termina sozinha; o bloqueio fica até alguém reativar. Nas políticas intermediária e rígida, quem está com item atrasado só é reativado depois de devolver. Bloqueios e suspensões feitos à mão não são desfeitos por devoluções. A pessoa vê o motivo no catálogo, no perfil e ao tentar pedir.
- **Usuários:** filtros de situação sempre visíveis (ativas, bloqueadas, suspensas, pendentes).
- **Histórico:** o caminho de cada pedido (pedido, aprovação ou recusa com motivo, retirada, devolução), com filtros por período, pessoa, item e situação.
- **Relatórios:** aba *Visão geral* (mais emprestados, atrasos, avarias) e aba *Auditoria*: data e hora, quem fez, quem foi afetado, item e motivo de cada ação, com filtros por período, pessoa e tipo de evento. Ações automáticas aparecem como feitas pelo "Sistema".

### Regras de negócio

| Regra | Onde |
|-------|------|
| RN01: todo pedido precisa de aprovação | Pedidos |
| RN02: devolução dentro do prazo máximo da categoria | Pedir emprestado |
| RN03: limite de itens por pessoa em cada categoria | Catálogo / Pedir emprestado |
| RN04: pedido aprovado expira se não for retirado no mesmo dia | Rotina automática |
| RN05: retirada registrada pelo QR code; o prazo começa aí | Leitor de QR |
| RN06: política de atraso (simples, intermediária ou rígida) | Configurações |
| RN07: devolução com defeito vai para manutenção e gera ocorrência | Registrar devolução |
| RN08: conta nova nasce pendente e precisa de aprovação | Cadastro / Contas |
| RN09: só itens disponíveis aparecem no catálogo | Catálogo |
| RN10: lembrete ao responsável liberado 2 h depois do pedido, uma vez | Meus empréstimos |

## Comandos

Dentro de `frontend/`:

| Comando | |
|---|---|
| `npm start` | Sobe em <http://localhost:4200> |
| `npm run dev` | Sobe em <http://localhost:3000> |
| `npm run build` | Build de produção estático |
| `npm run servir` | Serve o build em <http://localhost:4300>, com fallback de rotas |
| `npm run icones` | Regera `src/app/icones.ts` depois de usar um ícone novo |
| `npm test` | Testes (regras de negócio, seed e persistência) |
| `npm run lint` | Lint |

## Problemas comuns

- **`ENOENT ... package.json`**: rode o `npm install` dentro de `frontend/` (ou na raiz, que instala o front-end).
- **Câmera do leitor de QR não abre**: o navegador precisa de permissão e só libera câmera em `localhost` ou HTTPS. Sem câmera, digite o código no campo abaixo dela.
- **Avisos de `install-scripts` no npm**: se o build reclamar do `esbuild`, rode `npm install-scripts approve esbuild` dentro de `frontend/`.
