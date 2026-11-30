# Loja `materiais` (layout app) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `app` layout for the `materiais` store, plus private single-plan files and product-first e-mail subjects, tested only with synthetic data.

**Architecture:** The store slug selects a theme. The `app` theme gets its own presentational components under `src/components/membros/app/`. The pages keep the current session, data and access code. The folder importer gets one opt-in field and one privacy preflight.

**Tech Stack:** Next.js 16.4.3 (App Router), React, Tailwind 4, Supabase, Vitest. No new dependency.

**Spec:** `LOJA-GENERICA-PILOTO.md` (kept outside this repository) (approved on 30/11/2026, OK 1 only)

## Global Constraints

- Separate worktree, branch `feat/loja-materiais`, base `8f89a53`. Never touch the original `Area de membros` folder.
- **OK 1 covers building and tests with synthetic data only.** No commit, push, PR, deploy, real `.env.local`, real registration, Payt change or call to production. Commits belong to OK 2, so tasks end with a test checkpoint instead.
- No database, migration, access-rule or order-rule change. In the postback flow, only `role` is read and passed to the e-mail.
- Arquitetura stays the same: screens, e-mails, icon, importer destinations and font loading.
- Store slug `materiais`; display name comes from the store record. Column max 576 px (`max-w-xl`). Must work from 360 px.
- **Look replaced on 30/11 at Allan's request. It overrides every black, gold, Cormorant and `storeIconColors` mention below.** Light theme: background `#f4f7fc`, card `#ffffff`, tint `#e8f0fb`, border `#cfd9e8`, text `#021537`, secondary text `#4a5a78`, top bar `#021537`. Blue `#0064d6` opens and downloads; orange `#ff7703` with navy text is only for buying. Inter everywhere, no extra font. Logo, symbol and icons live in `public/themes/materiais/`; `storeInstall(slug)` gives the icons and install colors. The icon route is the original one.
- UI copy in Brazilian Portuguese. File URLs must never reach the HTML; downloads use `/[loja]/item/[id]/abrir`.
- Baseline on 30/11/2026: 181 files and 1,509 tests pass; lint has 0 errors and 3 old warnings; `npx next typegen` followed by `npx tsc --noEmit` is clean.

## Review Focus

1. The store is saved in `legacy` mode by mistake: customers must still see only what they bought and the bumps of that offer (Task 3).
2. A private product is registered again without the field, or with renamed files: refuse before any upload (Task 1).
3. An Arquitetura customer buys from `materiais`, so the notice kind is `produto_novo`: the subject must still name the product bought (Task 2).
4. Two owned offers share a bump, or a bump was bought without its main product: show each product once (Task 3).
5. A locked product has a missing or invalid checkout, or a cover fails to load: hide the offer, or show the title instead of a broken image (Tasks 3 and 4).

---

### Task 1: Private files in the folder importer

**Files:**
- Modify: `scripts/lib/cadastro-plano.mjs`, `scripts/lib/cadastro-executor.mjs`, `scripts/cadastrar-produto.mjs`, `docs/como-cadastrar-produto.md`
- Test: `tests/cadastro/arquivos-privados.test.ts`

**Interfaces:**
- Produces: `produto.txt` field `arquivos: privados`, parsed as `ficha.arquivosPrivados === true` (key absent otherwise). `LOJAS_SO_PRIVADAS: ReadonlySet<string>` (`materiais`) exported from `cadastro-plano.mjs`.

- [ ] **Step 1: Write failing tests**
  - `lerFicha` sets `arquivosPrivados: true`; any other value throws `/arquivos deve ser privados/`; without the field the key is absent.
  - `lerFicha` for `loja: materiais` without the field throws `/materiais exige arquivos: privados/`.
  - `montarPlano` with the field sends every `entregaveis/` file to `arquivos-restritos` and `capa.webp` to `arquivos`; without it, deliverables stay in `arquivos`.
  - `validarLote` rejects a public deliverable when `arquivosPrivados` is true, and also when `loja` is `materiais`.
  - `executarPlanos` rejects `/privado.*público/i` with 0 writes and 0 uploads when the stored product has a private own file and the plan has a public deliverable. Cover the same title, a renamed item and a renamed module.
  - `executarPlanos` rejects `/público.*privado/i` with 0 writes and 0 uploads when `arquivosPrivados` is true and the stored product has a public own file.
  - A private product can be registered again as private; external links do not count as own files.
- [ ] **Step 2:** Run `npx vitest run tests/cadastro/arquivos-privados.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the parser, the bucket choice and `validarLote`. Add `preflightPrivacyChange(db, plano, currentItems)` to the executor, called right after `preflightCompleteFiles`. It compares the whole product, not titles. The public-to-private refusal applies only to `arquivosPrivados`, because an existing test intentionally allows that change in the plans flow.
- [ ] **Step 4:** In `printPlan`, print `privado` or `público` after each file size, and the same for the cover and banner. Document the field and both refusals.
- [ ] **Step 5:** Run `npx vitest run tests/cadastro`. Expected: all PASS.

### Task 2: Theme, icon and e-mail

**Files:**
- Modify: `src/lib/membros/theme.ts`, `src/app/[loja]/layout.tsx`, `src/app/icons/[loja]/[size]/route.tsx`, `src/lib/domain/types.ts`, `src/lib/data/products.ts`, `src/lib/orders/process-postback.ts`, `src/lib/email/server.ts`, `src/lib/email/access-template.ts`, `tests/helpers/fakes.ts` (types only)
- Create: `src/app/[loja]/app-theme.css`
- Test: `tests/membros/app-theme.test.ts`, `tests/email/app-access-template.test.ts`, and a new case in `tests/orders/process-postback.test.ts`

**Interfaces:**
- Produces: `MemberThemeName = 'arquitetura' | 'app' | undefined`; `usesGroupedLibrary(store: Pick<Store, 'slug' | 'memberLibraryMode'>): boolean`; `storeIconColors(slug: string): { background: string; mark: string; ink: string }`; `NoticeProduct = { id: string; title: string; role?: ProductRole }`, used by `AccessNotice.products` and `getProductsForOrder`.

- [ ] **Step 1: Write failing tests**
  - `getMemberTheme('materiais') === 'app'`; `materiais-2`, `Materiais` and an empty slug return `undefined`.
  - `withMemberArtwork(product, 'materiais')` returns the same object.
  - `usesGroupedLibrary` is true for `materiais` in any mode and for any store in `grouped`; it is false for another store in `legacy`.
  - Icon colors: `materiais` is `#0a0a0a/#c9a961/#0a0a0a`; every other store is `#0b0b0c/#e11d2e/#ffffff`.
  - In the `materiais` e-mail, the subject is the same for `acesso_novo`, `produto_novo` and `reenvio`: `Seu acesso: Kit`, `Seu acesso: Kit e mais 1 material` and `Seu acesso: Kit e mais 2 materiais`. The `front` product comes first even when it is last in the list. Without `front`, use the first product. Line breaks are removed.
  - The `materiais` e-mail contains `#c9a961` and `#0a0a0a`. Arquitetura e-mails are byte-identical when `role` is added to their products.
  - `processPostback` passes `role` to `notify`, and the order data stays the same.
- [ ] **Step 2:** Run the three test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Limit `withMemberArtwork` to `arquitetura`. In the layout, keep the Barlow declaration and apply its variable only to Arquitetura; declare Cormorant with `preload: false` and apply its variable only to `app`. Select `role` in `getProductsForOrder` and in the resend.
- [ ] **Step 4:** In `app-theme.css`, root every rule in `[data-member-theme="app"]`. Set the spec colors through the `--member-*` variables and use dark text on `bg-destaque`.
- [ ] **Step 5:** Run the three files plus `tests/email`, `tests/orders` and `tests/membros`. Expected: all PASS.

### Task 3: Library rules and admin preview

**Files:**
- Create: `src/lib/membros/app-library.ts`
- Modify: `src/lib/access/contextual-complements.ts` (optional input flag only), `src/lib/membros/contextual-preview.ts`, `src/lib/data/contextual-page.ts`, `src/app/[loja]/page.tsx`, `src/app/[loja]/produto/[slug]/page.tsx`, `src/app/[loja]/item/[id]/page.tsx`, `src/app/[loja]/item/[id]/abrir/route.ts`
- Test: `tests/membros/app-library.test.ts`, and new cases in `tests/membros/contextual-preview.test.ts`

**Interfaces:**
- Consumes: `usesGroupedLibrary`, `getMemberTheme`.
- Produces: `buildAppOffers(input: ContextualInput): AppOffer[]`, where `AppOffer = { main: Product; extras: Product[]; available: { product: Product; checkoutUrl: string }[] }`. `ContextualInput` gains `contextualMains?: boolean`. `contextualPreviewRights(products, relations, preview, scenario?, contextualMains = false)` and `loadContextualInput(storeId, granted, preview, scenario?, contextualMains = false)`.

- [ ] **Step 1: Write failing tests**
  - Kit only; kit + 1 bump; kit + 3 bumps; a bump without the kit becomes `main`; two offers become two blocks; nothing owned returns `[]`.
  - A shared bump appears once across all blocks.
  - `available` contains only unowned complements of that offer with a valid HTTP(S) checkout, and prefers `studentCheckoutUrl`.
  - Unrelated products never appear, including those with `catalogVisibility: 'catalog'`.
  - With `contextualMains`, the preview scenarios `none`, `one` and `solo` treat a contextual non-complement as a main product. `contextualPreviewLevel` then keeps Básico for that main product. Without the flag, every current result stays the same.
- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement using `projectContextualLibrary`, `projectProductComplements` and `preferredCheckoutUrl`. Do not create another access rule. Replace the four direct `memberLibraryMode === 'grouped'` checks in the member routes with `usesGroupedLibrary(store)`, and pass `getMemberTheme(store.slug) === 'app'` as `contextualMains`.
- [ ] **Step 4:** Run both files plus `tests/access` and `tests/membros`. Expected: all PASS.

### Task 4: App screens

**Files:**
- Create in `src/components/membros/app/`: `app-shell.tsx`, `app-cover.tsx`, `app-login.tsx`, `app-home.tsx`, `app-product.tsx`, `app-account.tsx`
- Create: `src/app/[loja]/conta/page.tsx`
- Modify: the `entrar`, home, product and item pages, only to choose the layout; `src/components/membros/whatsapp-button.tsx`
- Test: `tests/membros/app-screens.test.ts`, `tests/membros/app-routes.test.ts`

**Interfaces:**
- Consumes: `AppOffer[]`, the existing `EntrarForm`, `MaterialHelp`, `InstallAppButton`, `PreviewControls`, `LockedModules`, `ProductUpgrade` and `withPreview`.
- Produces: `AppShell({ store, children, active, preview, complementScenario, simulationHref, supportUrl })`, with `active: 'home' | 'account' | null`. `WhatsAppFloating({ href, className = 'right-5 bottom-5' })`; its default output must not change.

- [ ] **Step 1: Write failing tests**
  - **Home:** shows `Olá, {primeiro nome}`, `Comece por aqui`, `Seus extras` and `Complete seu material`; empty sections are absent; locked links open in a new tab with `noopener noreferrer`; with nothing owned, it explains that access appears after payment and shows support.
  - **Product:** shows the cover, title, description and one download link per file, pointing to `/materiais/item/{id}/abrir`; the stored file URL is absent from the markup; locked modules and the upgrade still appear for Básico.
  - **Shell:** has Início and Conta, with `aria-current="page"` on the active one; keeps the preview controls and the "Voltar ao painel" link in preview; WhatsApp sits above the bottom nav.
  - **Cover:** falls back to the product title when there is no image or it fails to load.
  - **Account:** shows the e-mail, Instalar app, WhatsApp and Sair (`POST /sair?loja=materiais`). In preview, there is no logout form. `/{loja}/conta` is 404 for every other store.
  - **Routes:** `materiais` in `legacy` mode renders the app home without unrelated products. A direct URL to an unowned product redirects to the home and shows a neutral message without that product's title. A file or link item page redirects to its product, keeping preview parameters. A video item keeps the current page. Arquitetura keeps its current home.
- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Every page must finish its current session and access checks before choosing the layout. The login reuses `EntrarForm` and keeps Turnstile, the honeypot and the form stamp. If there are no files, show a support message.
- [ ] **Step 4:** Run both files plus `tests/membros`, `tests/auth` and `tests/content`. Expected: all PASS.

### Task 5: Synthetic end-to-end check

**Files:**
- Create: `scripts/qa-loja-materiais-fixture.mjs` (loopback only, based on `qa-contextual-complements-fixture.mjs`; every external key and URL replaced with a local value)
- Output outside the repository: screenshots in `OPENBOT\Time v2\telas-loja-materiais\`

- [ ] **Step 1:** Build a fixture with the kit, 3 bumps and a second unrelated offer. Scenarios: kit; kit + 1; kit + 3; bump only; two offers; none. Include an Arquitetura store for comparison. Refuse every write except `item_access` and login attempts, which stay in memory.
- [ ] **Step 2:** Run `npx vitest run --maxWorkers=4 --testTimeout=20000`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, and `npm run build` with only synthetic environment values. Expected: every command succeeds, with no new lint warning.
- [ ] **Step 3:** Using Python Playwright, check login, home, product, account and the no-purchase screen at 360, 390, 768 and 1440 px. Block every request that is not loopback. Expected: no horizontal overflow, console error or broken image; the bottom nav and WhatsApp do not overlap; keyboard focus is visible; no file URL appears in the HTML; a direct download without access is refused.
- [ ] **Step 4:** Compare Arquitetura before and after the changes: same login, home and product HTML (ignoring generated asset names) and same e-mail bytes. Check that its pages do not preload Cormorant.
- [ ] **Step 5:** Request one independent review of the whole diff. Fix confirmed findings and repeat the affected checks.
- [ ] **Step 6:** Confirm that there is no commit, push, real `.env.local` or running server, and that the original folder still has 174 changes.
