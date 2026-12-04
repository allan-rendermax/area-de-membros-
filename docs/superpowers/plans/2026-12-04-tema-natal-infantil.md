# Plano: tema de Natal para o nicho Infantil na loja `materiais` (Nexus Center)

Data: 04/12/2026. Executor: Codex. Revisor: Claude.

## Objetivo

Na loja `materiais` (tema `app`), os produtos da trilha **Infantil** (hoje: O Mundo em Detalhes) passam a usar um visual vermelho e de Natal, alegre e infantil. Os outros nichos (Aviação, Construção, Religião) continuam exatamente como estão: azul, laranja e marinho. A loja `arquitetura` não muda nada.

## Onde o tema de nicho vale

1. **Página do produto** (`src/app/[loja]/produto/[slug]/page.tsx`): se `product.track` for de um nicho com tema, a página inteira (topo, fundo, botões, barra de baixo e rodapé) usa o tema do nicho.
2. **Início** (`render-app-home.tsx` / `app-home.tsx`):
   - se **todos** os nichos que o cliente vê têm o mesmo tema de nicho, a página inteira usa esse tema;
   - se o cliente tem nichos misturados (por exemplo, Aviação e Infantil), a página fica no tema padrão, e só a `<section>` do nicho Infantil usa o tema (variáveis aplicadas no wrapper da seção, com fundo e borda próprios).
3. **Conta** (`src/app/[loja]/conta/page.tsx`): mesma regra do Início (usar os nichos do cliente).
4. **Login, boas-vindas, acesso e e-mail:** sem mudança (ali não se sabe o nicho).
5. **Prévia do admin** (`?nicho=`): deve respeitar o nicho escolhido na prévia.

## Como fazer

- Em `src/lib/membros/theme.ts`, criar `nicheTheme(track: string | null | undefined): 'natal' | undefined`. Usar `nicheKey` de `src/lib/membros/niches.ts`, com o mapa `{ infantil: 'natal' }`. Só vale quando `getMemberTheme(storeSlug) === 'app'`.
- `AppShell` recebe a prop opcional `nicheTheme?: 'natal'` e põe `data-niche-theme="natal"` no `<div>` externo dele.
- Em `src/app/[loja]/app-theme.css`, criar o bloco do tema. Para cobrir também o fundo e o rodapé, que ficam fora do AppShell, usar `[data-member-theme="app"]:has([data-niche-theme="natal"])` nas variáveis da página inteira. Para a seção do Início com nichos misturados, usar `[data-member-theme="app"] section[data-niche-theme="natal"]`. Toda regra começa por `[data-member-theme="app"]`.
- Nenhuma cor nova escrita direto nos componentes: só variáveis CSS.

## Paleta "natal" (conferir o contraste com AA de 4,5:1 no texto e 3:1 em componentes)

| Variável | Valor | Uso |
|---|---|---|
| `--member-fundo` | `#fdf6ec` | creme quente |
| `--member-superficie` | `#ffffff` | cards |
| `--member-superficie-2` | `#fbe9e4` | áreas suaves |
| `--member-borda` | `#efd2c6` | bordas |
| `--member-texto` | `#2b1414` | texto |
| `--member-texto-suave` | `#6b4a44` | texto secundário |
| `--member-destaque` / hover | `#c8102e` / `#a10d25` | abrir e baixar (texto branco) |
| `--member-focus` | `#c8102e` | foco |
| `--app-topo` | `#7a0f14` | topo vermelho-escuro |
| borda do topo | `#f2b33d` | faixa dourada de 3 px |
| `--app-compra` / hover | `#1b7a3a` / `#15652f` | comprar (verde de Natal, **texto branco**; conferir que nenhum componente põe texto marinho sobre `--app-compra` nesse tema) |
| `::selection` | `#ffd7d0` | seleção |

Toque infantil e de Natal, só em CSS e leve:
- cantos mais redondos nos cards e botões (`1rem`);
- no topo, um padrão discreto de flocos ou estrelas feito com `radial-gradient` (sem imagem nova, opacidade baixa, sem atrapalhar a leitura do nome da loja);
- títulos `.app-title` um pouco mais arredondados (pode usar `font-weight` e `letter-spacing`; **sem fonte nova**).
- Respeitar `prefers-reduced-motion`: nenhuma animação nova.

## Testes

- Teste unitário de `nicheTheme`: "Infantil", " infantil ", "INFANTIL" → `natal`; "Aviação", vazio e `null` → `undefined`.
- Teste da regra do Início: todos Infantil → página inteira no tema; misturado → só a seção.
- Teste de que a loja `arquitetura` e os produtos de outros nichos não recebem `data-niche-theme`.
- Rodar `npx vitest run --testTimeout=30000 --hookTimeout=30000`, `npx tsc --noEmit` e `npx eslint` nos arquivos tocados.

## Fora do escopo

Não mexer em banco, migrations, e-mails, Payt, admin nem na loja `arquitetura`. Não fazer commit nem build (o Claude faz).
