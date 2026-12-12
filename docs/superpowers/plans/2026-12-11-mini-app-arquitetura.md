# Mini app da loja `/arquitetura`: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** trocar a vitrine escura da loja `/arquitetura` pelo mini app aprovado em 11/12/2026, ligado por uma chave que volta atrás sem mexer em código.

**Architecture:** um tema novo, `mini`, com componentes próprios em `src/components/membros/mini/`. As páginas continuam com a mesma sessão, as mesmas compras e a mesma rota de download; só muda a tela. A variável `MINI_APP_STORES` decide quais lojas usam o tema: vazia, tudo fica como hoje.

**Tech Stack:** Next.js 16.4.3 (App Router), React 19, Tailwind 4, Supabase, Vitest. Nenhuma dependência nova.

**Spec:** `docs/piloto-mini-app/piloto-v2.html` (visual aprovado). Onde o piloto e este plano divergem, vale a seção "O que muda do piloto".

## Números de partida

Banco da área e avisos da Payt, consulta só de leitura em 11/12/2026, últimos 30 dias:

| Dado | Valor | O que decide |
|---|---|---|
| Clientes que abriram algum material | 1.076 | Mudança grande: precisa de chave e teste antes |
| Desses, abriram 1 produto só | 777 (72%) | O início tem que ser bom para quem tem um material |
| Vendas com `utm_source=area_de_membros` | 11 pedidos, R$ 397,91 brutos | Linha de base do cross-sell. Não inclui o banner do Protocolo no Atlas de Patologias, que sai sem marcação |
| Pessoas só com a versão básica (todo o histórico) | 504 | Público do upgrade: 381 em Patologias, 69 em Paisagismo, 32 em Hospitalar, 24 nos outros |
| Atlas com checkout de upgrade cadastrado | 0 de 10 | O botão de upgrade hoje manda falar com o suporte |

## O que muda do piloto

O piloto usou arquivos de exemplo. No catálogo real, quase todo Atlas é um arquivo ou link só por versão ("Atlas completo + 3 bônus" é um link).

| No piloto | Na loja real | Motivo |
|---|---|---|
| Atalhos Pranchas, Salvos, Bônus, Ajuda | Buscar, Grupo, Instalar, Ajuda | Não existem pranchas nem bônus separados para filtrar |
| Filtros Pranchas e Bônus no Acervo | Filtro por trilha (Atlas Visuais, Softwares e IA...) | A trilha existe no cadastro |
| Estrela e Salvos | Fora | Com um arquivo por produto, salvar não ajuda |
| "3 de 5 arquivos liberados" | "Você tem a versão básica" + botão de upgrade | Básico e Completo são arquivos diferentes, não partes de uma soma |
| Grade de materiais sempre | Com 1 material, a lista de arquivos dele entra no início | 72% abrem um produto só |

## Global Constraints

- Base: `origin/main` em `d04586d` ou mais novo. A pasta local está 4 commits atrás. Trabalhar em worktree separado, branch `feat/mini-app-arquitetura`.
- Com `MINI_APP_STORES` vazia, o HTML de `/arquitetura`, `/materiais` e das outras lojas não muda, com uma exceção: o link do banner do Protocolo ganha a marcação de origem (Tarefa 4). Os testes atuais passam sem edição, fora os que este plano cita.
- Nenhuma mudança em banco, migração, pedidos, regras de acesso, e-mails ou termos de primeiro acesso.
- O endereço do arquivo (`item.url`) nunca chega ao HTML nem a componente de cliente. Download só por `/[loja]/item/[id]/abrir`.
- Cores: navy `#081730 #0d2346 #14335f #1d4a86 #2f66ad`; laranja `#ff6a1a #ff8f2e`; amarelo `#ffc42e`; fundo `#f3f6fb`; borda `#dfe6f0`; texto `#0d1c36`; texto suave `#55647f`. Sobre laranja e amarelo, texto navy `#081730`.
- Fontes: Inter na interface; Barlow Condensed (já carregada na loja) só no título do cartão principal, do produto e do destaque.
- Coluna de no máximo 576 px (`max-w-xl`), sem rolagem lateral a partir de 320 px. Alvo de toque mínimo de 44 px.
- Texto de tela em português. Sem promessa nova: o destaque diz "Todos os Atlas em um acesso só, por R$ 97."
- Todo link interno passa por `withPreview(href, preview, scenario)`.
- Sem `supportUrl`, os botões de ajuda usam `mailto:` com `SUPPORT_EMAIL`, de `src/lib/support/contact.ts`.
- Publicar, mudar variável na Vercel e cadastrar checkout: só com OK do Allan.

## Review Focus

1. Cliente sem nenhuma compra liberada, ou com todas canceladas: vê aviso e suporte, nunca tela vazia nem erro (Tarefa 3).
2. Último material aberto foi despublicado ou não é mais da versão da pessoa: o cartão principal pula para o próximo válido (Tarefa 2).
3. Link antigo de e-mail ou anúncio com `?comprar=slug`: leva ao produto comprado ou à oferta certa, sem ciclo (Tarefa 3).
4. Falha ao ler as ligações entre produtos: a pessoa continua vendo tudo o que comprou (Tarefa 2).
5. Quem já tem o Arq Black não pode ver a oferta do Arq Black (Tarefa 6).

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/lib/membros/mini-app.ts` | Chave e escolha do tema no servidor |
| `src/lib/membros/mini-library.ts` | Regras puras: compras, ofertas, arquivos, cartão principal, busca |
| `src/lib/data/mini-page.ts` | Carrega os dados das quatro telas |
| `src/lib/membros/store-highlight.ts` | Destaque por loja (Arq Black) |
| `src/components/membros/mini/*.tsx` | Telas |
| `src/app/[loja]/mini-theme.css` | Cores, degradês e formas, tudo sob `[data-member-theme="mini"]` |
| `src/app/[loja]/acervo/page.tsx`, `src/app/[loja]/mais/page.tsx` | Rotas novas |

---

### Tarefa 1: Chave, tema, ícone e login

**Files:**
- Create: `src/lib/membros/mini-app.ts`, `src/app/[loja]/mini-theme.css`, `src/components/membros/mini/mini-mark.tsx`, `src/components/membros/mini/mini-login.tsx`, `public/themes/arquitetura/icone-192.png`, `icone-512.png`, `icone-maskable.png`
- Modify: `src/lib/env.ts`, `src/lib/membros/theme.ts`, `src/app/[loja]/layout.tsx`, `src/app/[loja]/manifest.webmanifest/route.ts`, `src/app/[loja]/entrar/page.tsx`, `src/app/[loja]/entrar/form.tsx`
- Test: `tests/membros/mini-theme.test.ts`

**Interfaces:**
- Produces: `env.miniAppStores: string[]`; `isMiniApp(slug: string): boolean`; `resolveMemberTheme(slug: string): MemberThemeName`; `MemberThemeName` ganha `'mini'`; `storeInstall(slug: string, theme?: MemberThemeName)`; `MiniMark({ size }: { size: number })`.

- [ ] **Step 1: Escrever os testes**

```ts
it('só liga nas lojas listadas e ignora espaços', () => {
  vi.stubEnv('MINI_APP_STORES', ' arquitetura , ')
  expect(resolveMemberTheme('arquitetura')).toBe('mini')
  expect(resolveMemberTheme('materiais')).toBe('app')
  expect(resolveMemberTheme('outra-loja')).toBeUndefined()
})
it('desligada, mantém o tema de hoje', () => {
  vi.stubEnv('MINI_APP_STORES', '')
  expect(resolveMemberTheme('arquitetura')).toBe('arquitetura')
})
it('usa ícone e cores do mini app só com o tema mini', () => {
  expect(storeInstall('arquitetura', 'mini')).toMatchObject({ background: '#f3f6fb', themeColor: '#0d2346' })
  expect(storeInstall('arquitetura', 'mini').icon('192')).toBe('/themes/arquitetura/icone-192.png')
  expect(storeInstall('arquitetura').icon('192')).toBe('/icons/arquitetura/192')
})
```

  Mais dois: o manifesto de `/arquitetura` com a chave ligada traz `theme_color: '#0d2346'`; o login com a chave ligada mostra "Arquitetura", o formulário e o Turnstile com `data-theme="light"`.
- [ ] **Step 2:** Rodar `npx vitest run tests/membros/mini-theme.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** `getMemberTheme` não muda, porque admin e e-mails dependem dele. Layout, viewport, manifesto e login passam a usar `resolveMemberTheme`. No layout, o tema `mini` carrega a Barlow Condensed e o mesmo bloco `<style>` claro do `app`.
- [ ] **Step 4:** Portar do piloto para `mini-theme.css` as variáveis, os dois degradês, o cartão com corte diagonal, os botões redondos, o seletor em pílula e a barra de baixo. `MiniMark` usa o SVG do monograma AP do piloto; os três PNG saem desse SVG (o `maskable` com 20% de margem).
- [ ] **Step 5:** Rodar `npx vitest run tests/membros`. Esperado: PASS, sem editar `app-theme.test.ts` nem `architecture-theme.test.ts`.
- [ ] **Step 6:** Commit `feat(arquitetura): chave e tema do mini app`.

### Tarefa 2: Regras e dados

**Files:**
- Create: `src/lib/membros/mini-library.ts`, `src/lib/data/mini-page.ts`
- Modify: `src/lib/data/products.ts`
- Test: `tests/membros/mini-library.test.ts`, `tests/content/product-queries.test.ts`

**Interfaces:**
- Consumes: `ContextualInput`, `projectContextualLibrary`, `projectProductComplements`, `preferredCheckoutUrl`, `canAccessProductModule`, `materialTitle`, `resourceLabel`, `loadStoreAccess`, `loadContextualInput`, `contextualPreviewLevel`, `listRecentProductVisits`, `withMemberArtwork`.
- Produces:

```ts
export type MiniFile = { id: string; title: string; kind: ItemKind; typeLabel: string; coverUrl: string | null; productId: string; productTitle: string; track: string; href: string }
export type MiniOffer = { product: Product; checkoutUrl: string; fits: boolean }
export type MiniHero = { product: Product; resume: MiniFile | null }
export function buildMiniOwned(input: ContextualInput): Product[]
export function buildMiniOffers(input: ContextualInput): MiniOffer[]
export function buildMiniFiles(args: { storeSlug: string; products: readonly Product[]; modules: ReadonlyMap<string, ModuleWithItems[]>; levelOf: (product: Product) => AccessLevel | undefined; preview: PreviewContext; scenario?: string }): MiniFile[]
export function pickMiniHero(owned: readonly Product[], files: readonly MiniFile[], visits: readonly { itemId: string }[]): MiniHero | null
export function matchesFile(file: MiniFile, query: string): boolean
// products.ts
export async function listModulesForProducts(productIds: readonly string[], opts: { publishedOnly: boolean }): Promise<Map<string, ModuleWithItems[]>>
// mini-page.ts
export type MiniPage = { store: Store; customer: CustomerRow | null; preview: PreviewContext; scenario?: string; input: ContextualInput; owned: Product[]; offers: MiniOffer[]; files: MiniFile[]; hero: MiniHero | null; supportUrl: string | null }
export async function loadMiniPage(loja: string, query: Record<string, string | string[] | undefined>): Promise<MiniPage>
```

- [ ] **Step 1: Escrever os testes**, com `product()` e `relation()` de `tests/fixtures/contextual-products.ts`:
  - `buildMiniOwned` lista cada compra uma vez, principal antes do complemento. Com `relations: []`, lista as mesmas compras.
  - `buildMiniOffers` traz primeiro os complementos do que a pessoa tem (`fits: true`), depois o catálogo não comprado (`fits: false`), sem repetir. Deixa de fora: produto já comprado, rascunho, checkout ausente ou `javascript:`, e complemento de um principal que a pessoa não tem.
  - O par antigo `complementaryProductId` também conta como `fits: true`.
  - `buildMiniFiles` em produto `versions`: nível `complete` não lista o módulo `basic`, e vice-versa. Item "Clique Aqui" vira o título do produto. `href` de arquivo e link é `/arquitetura/item/<id>/abrir`; de vídeo, `/arquitetura/item/<id>`.
  - `JSON.stringify(files)` não contém `segredo.pdf` quando `item.url` contém.
  - `pickMiniHero` usa a visita mais recente que ainda está em `files`; com a primeira inválida, usa a segunda; sem visita válida, devolve `{ product: owned[0], resume: null }`; sem compra, `null`.
  - `matchesFile`: `'INFILTRACAO'` acha "Infiltração em laje"; `'hospitalar'` acha pelo nome do produto; `'  '` acha tudo.
  - `listModulesForProducts([])` devolve um mapa vazio sem consultar o banco; com dois ids, faz uma consulta só.
- [ ] **Step 2:** Rodar `npx vitest run tests/membros/mini-library.test.ts tests/content/product-queries.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** `listModulesForProducts` usa o mesmo `select` e filtros de `listModulesWithItems`, com `.in('product_id', ids)`. `loadMiniPage` confere sessão ou prévia antes de ler qualquer dado. Se o histórico falhar, segue com `visits = []`.
- [ ] **Step 4:** Rodar o mesmo comando. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arquitetura): regras e dados do mini app`.

### Tarefa 3: Estrutura e Início

**Files:**
- Create: `src/components/membros/mini/mini-shell.tsx`, `mini-icons.tsx`, `mini-home.tsx`, `mini-file-row.tsx`
- Modify: `src/app/[loja]/page.tsx`
- Test: `tests/membros/mini-routes.test.ts` (mesmos mocks de `app-routes.test.ts`, mais `listModulesForProducts`)

**Interfaces:**
- Consumes: `loadMiniPage`, `isMiniApp`, `InstallPromptCapture`, `PreviewControls`, `AppSupportLink`, `AppCover`, `resolveContextualRequest`, `getCommunityWhatsappUrl`.
- Produces: `MiniShell({ page, active, children }: { page: MiniPage; active: 'home' | 'acervo' | 'mais' | 'conta' | null; children: ReactNode })`; `MiniFileRow({ file, showProduct }: { file: MiniFile; showProduct?: boolean })`.

- [ ] **Step 1: Escrever os testes**, com a chave ligada:
  - Com 2 compras: o cartão principal, "Meus materiais" com 2 links de produto e uma sugestão com `fits: true`. Não aparece "MEUS MATERIAIS" em maiúsculas nem o banner antigo.
  - Com 1 compra: "Seus arquivos" com o link `/arquitetura/item/<id>/abrir`, e nenhuma grade.
  - Com visita recente: o botão do cartão é "Continuar" e abre o arquivo. Sem visita: "Abrir material" e leva ao produto.
  - Sem compra: "Nenhum material liberado ainda" e o contato do suporte, sem cartão.
  - `?comprar=` de produto comprado redireciona para `/arquitetura/produto/<slug>`; de item do catálogo não comprado, para `/arquitetura/mais?comprar=<slug>`; de complemento do que a pessoa tem, para `/arquitetura/produto/<pai>?complemento=<slug>#complementos`; de slug desconhecido, mostra "Este material não está liberado no seu acesso."
  - Sem `communityWhatsappUrl`, o atalho Grupo some e restam 3.
  - Sem sessão, redireciona para `/arquitetura/entrar` antes de carregar dados.
  - Com a chave desligada, o teste atual "mantém a tela atual da Arquitetura" continua passando.
- [ ] **Step 2:** Rodar `npx vitest run tests/membros/mini-routes.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar `MiniShell`.** Barra com Início `/`, Acervo `/acervo`, Mais `/mais`, Conta `/conta`, com `aria-current="page"` na ativa. O link "Voltar ao painel" e os controles de prévia ficam como no `AppShell`.
- [ ] **Step 4: Implementar `MiniHome`.** Topo com monograma, "Olá, <primeiro nome>" e lupa. Atalhos: Buscar (`/acervo#buscar`), Grupo, Instalar (`/conta#instalar`), Ajuda. O cartão usa a capa do produto do lado direito do corte; sem capa, fica só o degradê. Links de `/abrir` são `<a target="_blank">`, sem `next/link`, para a pré-carga não disparar download.
- [ ] **Step 5:** Rodar `npx vitest run tests/membros`. Esperado: PASS.
- [ ] **Step 6:** Commit `feat(arquitetura): início do mini app`.

### Tarefa 4: Tela do produto

**Files:**
- Create: `src/components/membros/mini/mini-product.tsx`
- Modify: `src/app/[loja]/produto/[slug]/page.tsx`, `src/app/[loja]/item/[id]/page.tsx`, `src/components/membros/pathology-upsell.tsx`
- Test: `tests/membros/mini-routes.test.ts`

**Interfaces:**
- Consumes: `MiniShell`, `MiniFileRow`, `ProductUpgrade`, `AppAvailable`, `PathologyUpsell`, `MaterialHelp`, `CommunityWhatsapp`.
- Produces: `MiniProduct({ page, product, level, files, lockedModules, blocked }: { page: MiniPage; product: Product; level: AccessLevel; files: MiniFile[]; lockedModules: ModuleWithItems[]; blocked: boolean })`.

- [ ] **Step 1: Escrever os testes:**
  - Com 1 arquivo, "Abrir material" aponta para `/arquitetura/item/<id>/abrir`. Com mais de 1, o botão some e a lista aparece.
  - Nenhum texto "Concluir", "Próximo conteúdo" ou "Conteúdo anterior".
  - Nível `basic` com módulo `complete` publicado: "Você tem a versão básica" e o botão de upgrade, com o checkout quando existe e com o suporte quando não existe.
  - Nível `complete`: nada de upgrade.
  - `#complementos` lista só complementos daquele produto; `?complemento=<slug>` destaca o pedido.
  - Produto não comprado redireciona para `/arquitetura?comprar=<slug>`. Item de arquivo ou link redireciona para o produto; vídeo mantém a tela atual.
  - O link do banner do Protocolo termina em `?utm_source=area_de_membros&utm_medium=banner&utm_campaign=arquitetura&utm_content=protocolo-anti-retrabalho`.
  - `?bloqueado=1` mostra "Este conteúdo não faz parte da sua versão atual."
- [ ] **Step 2:** Rodar o arquivo. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Topo em degradê com capa, título e versão; folha clara com a lista, upgrade, complementos e ajuda. O selo da versão só aparece quando `contentMode === 'versions'`. `PathologyUpsell` continua no Atlas de Patologias.
- [ ] **Step 4:** Rodar `npx vitest run tests/membros`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arquitetura): tela do produto no mini app`.

### Tarefa 5: Acervo com busca

**Files:**
- Create: `src/app/[loja]/acervo/page.tsx`, `src/components/membros/mini/mini-acervo.tsx` (cliente)
- Test: `tests/membros/mini-acervo.test.ts`

**Interfaces:**
- Consumes: `MiniFile[]`, `matchesFile`, `MiniFileRow`.
- Produces: `MiniAcervo({ files }: { files: MiniFile[] })`.

- [ ] **Step 1: Escrever os testes:**
  - Digitar "orcamento" deixa só os arquivos com essa palavra no título ou no produto.
  - Filtros: "Tudo" mais uma pílula por trilha comprada; com uma trilha só, o seletor some.
  - Busca e filtro valem juntos. Sem resultado: "Nada encontrado" e "Tente outra palavra ou escolha Tudo."
  - Com menos de 5 arquivos, o campo de busca não aparece.
  - `/acervo` devolve `notFound` em loja fora da chave.
- [ ] **Step 2:** Rodar `npx vitest run tests/membros/mini-acervo.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Campo `type="search"`, 16 px (evita zoom no iPhone), com `id="buscar"` e foco ao chegar por `#buscar`. Quando o campo não aparece, o atalho Buscar do Início também some.
- [ ] **Step 4:** Rodar `npx vitest run tests/membros`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arquitetura): acervo com busca`.

### Tarefa 6: Mais materiais e Arq Black

**Files:**
- Create: `src/app/[loja]/mais/page.tsx`, `src/components/membros/mini/mini-offers.tsx` (cliente), `src/lib/membros/store-highlight.ts`
- Modify: `src/lib/membros/last-chance.ts` (só exportar `ARQ_BLACK_CODES`)
- Test: `tests/membros/mini-offers.test.ts`

**Interfaces:**
- Consumes: `MiniOffer[]`, `listAllOrderRefsByEmail`, `ARQ_BLACK_CODES`.
- Produces: `type StoreHighlight = { title: string; text: string; buttonText: string; checkoutUrl: string | null; skipCodes: readonly string[] }`; `STORE_HIGHLIGHTS: Readonly<Record<string, StoreHighlight>>`; `highlightFor(slug: string, paidCodes: readonly string[]): StoreHighlight | null`.

- [ ] **Step 1: Escrever os testes:**
  - `highlightFor('arquitetura', ['45E268'])` é `null`, e o mesmo para os outros cinco códigos do Arq Black.
  - Com `checkoutUrl: null` ou inválido, devolve `null`.
  - "Combina com você" mostra `fits: true`; "Todos" mostra tudo. Sem nenhum `fits`, abre direto em "Todos" e sem seletor.
  - `?comprar=<slug>` põe aquele produto em primeiro, destacado.
  - O link de cada oferta é o `checkoutUrl` intacto, com `utm_source=area_de_membros`.
  - Na prévia do admin, a oferta aparece sem link.
  - Sem oferta nem destaque: "Você já tem tudo desta loja."
  - Se a leitura dos pedidos falhar, a página abre sem o destaque.
- [ ] **Step 2:** Rodar `npx vitest run tests/membros/mini-offers.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Texto do destaque: título "Arq Black Vitalícia", texto "Todos os Atlas em um acesso só, por R$ 97.", botão "Liberar todos os Atlas". Entra com `checkoutUrl: null` até o Allan passar o link; nulo, o cartão não aparece.
- [ ] **Step 4:** Rodar `npx vitest run tests/membros`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arquitetura): mais materiais e destaque`.

### Tarefa 7: Conta, carregamento e peças compartilhadas

**Files:**
- Create: `src/components/membros/mini/mini-account.tsx`
- Modify: `src/app/[loja]/conta/page.tsx`, `src/components/membros/app/app-loading.tsx`
- Test: `tests/membros/mini-routes.test.ts`, `tests/membros/app-screens.test.ts` (acrescentar o caso `mini`)

**Interfaces:**
- Consumes: `MiniShell`, `InstallAppButton`, `AppSupportLink`.
- Produces: `MiniAccount({ page }: { page: MiniPage })`.

- [ ] **Step 1: Escrever os testes:** a Conta mostra o e-mail, instalar (`id="instalar"`), suporte e o formulário `POST /sair?loja=arquitetura`; na prévia não há "Sair"; o carregamento no tema `mini` é claro e some no login; com a chave desligada, `/arquitetura/conta` continua `notFound`.
- [ ] **Step 2:** Rodar os dois arquivos. Esperado: FAIL.
- [ ] **Step 3: Implementar.** "Minhas compras" do piloto vira a lista de títulos de `page.owned`, sem valor nem data.
- [ ] **Step 4:** Rodar `npx vitest run --maxWorkers=4`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint` e `npm run build`. Esperado: tudo passa, sem erro novo.
- [ ] **Step 5:** Commit `feat(arquitetura): conta e carregamento do mini app`.

### Tarefa 8: Conferência visual

- [ ] **Step 1:** Subir local com `MINI_APP_STORES=arquitetura` e abrir a prévia do admin (`?previa=1`) em 320, 375, 768 e 1440 px: login, início com 1 e com vários materiais, produto básico, produto completo, acervo, mais, conta.
- [ ] **Step 2:** Comparar com `piloto-v2.html` lado a lado. Conferir contraste (4,5:1 no texto), foco pelo teclado, nome longo ("Atlas Visual do Design Biofílico — Guia Técnico para Projetar com a Natureza") e capa quebrada.
- [ ] **Step 3:** Abrir `/materiais` e conferir que nada mudou.
- [ ] **Step 4:** Guardar os prints em `docs/qa/mini-app-20261211/` e mandar para o Allan.

### Tarefa 9: Publicação em três passos (cada um com OK do Allan)

- [ ] **Passo A, chave desligada:** enviar a branch, abrir o PR e publicar com `MINI_APP_STORES` vazia. Conferir `/arquitetura` e `/materiais` no ar: iguais a antes.
- [ ] **Passo B, teste fechado:** ligar a variável só no ambiente Preview da Vercel. O Allan entra com a conta de aluno de teste, no celular, e abre um arquivo, um link e uma oferta. Antes, conferir se o Preview tem as variáveis do Supabase; se não tiver, testar pela máquina local. O Preview usa o banco real: não criar, editar nem apagar nada pelo admin nele.
- [ ] **Passo C, no ar:** ligar `MINI_APP_STORES=arquitetura` em produção e publicar de novo. Fazer de manhã, fora dos horários de escala (08h, 12h, 18h, 23h).
- [ ] **Volta atrás:** esvaziar a variável e publicar de novo. Se for urgente, usar o Instant Rollback da Vercel.

## Como saber se deu certo

Comparar os 14 dias depois do Passo C com os 14 dias antes. Deixar de fora as vendas do banner do Protocolo (`utm_medium=banner`), que antes não eram contadas:

| Medida | Hoje (30 dias) | Fonte |
|---|---|---|
| Vendas por dentro da área | 11 pedidos, R$ 397,91 brutos | `payt_events` com `area_de_membros` |
| Clientes que abriram material | 1.076 | `item_access` |
| Aberturas de material | 5.209 | `item_access` |

Voltar atrás se os clientes que abrem material caírem mais de 20% ou se os pedidos de suporte sobre acesso subirem de forma clara. Com 11 vendas por mês, oscilação pequena em venda não prova nada.

## O que depende do Allan

1. **Checkout do Arq Black para a área de membros**, de preferência um link só dela, com `utm_source=area_de_membros`. Sem ele, o cartão fica escondido.
2. **Checkout de upgrade de três Atlas:** Patologias (381 pessoas só com a básica), Paisagismo (69) e Hospitalar (32). Juntos são 482 dos 506 acessos básicos. Em Paisagismo e Hospitalar o plano de upgrade já existe na área; falta pôr o link no cadastro. Em Patologias não achei plano de upgrade: falta criar. Isso rende mesmo sem o mini app.
3. **Contato de suporte da loja.** A `/arquitetura` está sem WhatsApp e sem link de suporte no cadastro. Até lá, "Ajuda" abre o e-mail de suporte.

## Fora desta versão

- Termos de primeiro acesso: continuam escuros.
- E-mail de acesso: continua com as cores atuais.
- "Ver vitrine do cliente" no admin: continua mostrando o layout antigo.
- Salvar arquivo, fatiar os Atlas por prancha e levar o mini app para `/materiais`.
