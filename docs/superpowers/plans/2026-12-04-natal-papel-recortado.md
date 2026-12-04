# Plano: Natal em papel recortado na trilha Infantil (loja materiais)

Data: 04/12/2026. Executor: Codex. Revisor: Claude.
Base: commit `e39e6b5` (tema de Natal discreto já no ar). Este plano **amplia** esse tema; não muda nada fora dele.

## Objetivo

Para quem está no tema `natal` (produtos com trilha Infantil, hoje só O Mundo em Detalhes), a área deve parecer um cartão de Natal em **papel recortado em camadas**: fundo creme de papel, vermelho profundo, dourado, nuvens recortadas, varal de luzinhas que piscam, vilarejo de papel no rodapé. E os arquivos passam a mostrar a **capa** de cada PDF na miniatura, no lugar do ícone genérico.

Modo: Operate (o cliente quer baixar o material). A festa fica na moldura (topo e rodapé); o conteúdo continua fácil de ler e de tocar.

## Escopo de arquivos

- `src/components/membros/app/app-files.tsx` (miniatura de capa)
- `src/components/membros/app/app-shell.tsx` (moldura natal)
- novo `src/components/membros/app/natal-frame.tsx` (SVGs: varal de luzes, nuvens, vilarejo, neve)
- `src/components/membros/app/app-sections.tsx` (estrelinha dourada no título da seção, só no natal; sombra de papel no banner)
- `src/app/[loja]/app-theme.css` (estilos e animações, todos sob `[data-niche-theme="natal"]`)
- `src/app/layout.tsx` (fonte Fraunces com `next/font/google`, variável `--font-natal`, `display: 'swap'`, subset latin, pesos 600 e 700)
- testes em `tests/membros/` (ver Testes)

Fora do escopo: banco, migrations, admin, e-mails, Payt, a loja `arquitetura`, os outros nichos. Não fazer commit, build nem deploy (o Claude faz).

## 1. Miniatura de capa nos arquivos (vale para qualquer loja app, só quando houver capa)

Em `AppFiles`, se `item.coverUrl` existir (e for http/https), trocar o quadradinho do ícone por uma capa vertical:
- `<img>` comum (sem next/image; as capas vêm do Storage público do Supabase), `width={56} height={76}`, `loading="lazy"`, `decoding="async"`, `alt=""` (o título já está ao lado), classes `h-[76px] w-[56px] shrink-0 rounded-md object-cover object-top`, borda 1px `border-borda`, sombra de papel `box-shadow: 0 2px 6px -1px rgb(43 20 20 / 0.22), 0 1px 1px rgb(43 20 20 / 0.12)`. Marcar com `data-file-cover`.
- Se a imagem falhar (`onError`), voltar ao ícone (precisa virar client component pequeno só para a miniatura, ex. `FileThumb`; o resto continua server).
- Sem `coverUrl`: exatamente como hoje (ícone).
- Hoje nenhum item da loja materiais tem capa, então nada muda visualmente nos outros nichos.

No tema natal, a miniatura fica levemente torta como papel colado: `rotate: -2deg`; no hover/foco do link, `rotate: 0deg; translate: 0 -2px` com `transition: rotate 320ms cubic-bezier(0.22,1,0.36,1), translate 320ms cubic-bezier(0.22,1,0.36,1)`. Itens pares giram `+1.5deg` (variar com `:nth-child(even)`).

## 2. Moldura natal no AppShell

Só quando o tema da página inteira é `natal` (`theme === 'natal'` no `AppShell`). Na loja com nichos misturados (seção marcada), **não** desenhar moldura: só as cores de hoje.

### 2a. Varal de luzes e nuvens recortadas (logo abaixo do `.app-topo`)

Componente `NatalGarland` (server component, SVG inline, `aria-hidden`, `pointer-events: none`):
- Uma faixa de nuvens creme em 2 camadas, com a borda de baixo recortada em arcos (scallops), sobre o vermelho do topo. Camada de trás `#ead6b3`, da frente `#f7ecd8`. Entre camadas, `filter: drop-shadow(0 3px 3px rgb(90 10 14 / 0.28))` para dar o degrau de papel. A nuvem da frente encosta no fundo creme da página (`--member-fundo: #fdf6ec`), então a transição do topo vermelho para o conteúdo vira uma borda de nuvem, não uma linha reta. Remover a faixa dourada reta de 3 px do topo só no modo página inteira (no modo seção ela continua).
- Um fio (curva em catenária, `stroke: #3a1a12`, 1.5 px) atravessando a largura dentro da faixa vermelha, com 9 a 11 lâmpadas em gota (`ellipse` com bocal escuro). Cores alternadas: dourado `#f2b33d`, branco quente `#fff1cc`, verde `#3aa35c`, vermelho claro `#ff5a5f`.
- Pendurados no fio, por linhas finas douradas, 3 enfeites de papel pequenos e espaçados: uma estrela dourada, um sino dourado, uma bola vermelha com faixa creme. Os desenhos são SVG feitos à mão, traço e preenchimento consistentes. **Nada de emoji nem caractere Unicode como ícone.**
- Altura total da faixa: ~56 px no celular, ~64 px acima de 576 px. Largura 100%, `preserveAspectRatio="none"` só na nuvem; o fio e as lâmpadas não podem esticar (usar um `<svg>` com `viewBox` fixo e lâmpadas posicionadas em %, ou repetir o padrão).

Animações (o momento principal da página):
- Lâmpadas: `natal-twinkle` 2.6s `ease-in-out` infinite alternate, opacidade 0.55 → 1 e brilho `filter: drop-shadow(0 0 4px <cor>)` de 0 → 1; atraso diferente por lâmpada (0, 0.4s, 0.9s, 1.3s...), para não piscarem juntas.
- Enfeites: `natal-sway` 5s `ease-in-out` infinite alternate, `rotate: -3deg → 3deg` com `transform-origin` no ponto do fio.

### 2b. Neve leve só no topo

Dentro do `.app-topo` + faixa (não sobre a lista de arquivos): 12 flocos (círculos brancos de 2 a 4 px, opacidade 0.5 a 0.85), `natal-snow` de 9 a 14 s `linear` infinite, descendo ~90 px e sumindo. `pointer-events: none`, atrás do texto do topo (o nome da loja e os botões ficam acima, `z-index`).

### 2c. Vilarejo de papel no fim da página

Componente `NatalVillage` (SVG inline, `aria-hidden`), logo antes do rodapé da loja, largura total, ~120 px de altura (140 px acima de 576 px):
- 3 camadas de colinas de neve creme (`#f7ecd8`, `#eedfc3`, `#e3cfa8`) com `drop-shadow` de papel entre elas.
- Silhuetas recortadas: 4 a 5 casinhas com janelas acesas em dourado `#f2b33d`, 3 pinheiros creme, 1 pinheiro verde `#2f7a45` com estrela dourada, 2 renas creme. Formas simples, como papel cortado com tesoura.
- Janelas acesas: uma ou duas fazem `natal-window` (opacidade 0.7 → 1) 3.5 s, bem sutil.
- O rodapé (`footer`) continua legível por cima/abaixo; o botão flutuante do WhatsApp não pode cobrir o texto do rodapé.

## 3. Tipografia e detalhes do tema natal

- Fonte de títulos: **Fraunces** (serifa macia, cara de livro de história) via `next/font/google`, variável `--font-natal`. Aplicar só em `[data-niche-theme="natal"] .app-title` (`font-family: var(--font-natal), Georgia, serif; font-weight: 700; letter-spacing: 0`). Corpo continua Inter.
- Títulos de seção (`AppSection`) no natal: cor `#7a0f14` e uma estrelinha dourada SVG (14 px) antes do texto, `aria-hidden`. Fazer isso por CSS ou por prop; sem mudar o texto.
- Banner do produto (`AppMainCover` dentro do natal): sem borda cinza; sombra de papel `0 14px 28px -16px rgb(122 15 20 / 0.55)`; cantos `var(--app-raio)`.
- Cards de arquivo no natal: fundo `#fffdf8`, borda `#efd2c6`, sombra `0 1px 0 rgb(122 15 20 / 0.06), 0 6px 14px -10px rgb(122 15 20 / 0.35)`. Sem borda lateral colorida grossa, sem sombra dura deslocada.
- Botão "Baixar" no natal: no hover, o ícone de download desce 2 px e volta (`natal-nudge` 420 ms, uma vez por hover). Pressionado: `translate: 0 1px` (já existe).
- Entrada dos cards de arquivo (uma vez, ao carregar): `natal-hang` 520 ms `cubic-bezier(0.22,1,0.36,1)` com atraso de 70 ms por item (até 6), de `translate: 0 -6px; rotate: -0.6deg; opacity: 0.35` para o normal. O estado final é o visível de sempre.
- Fundo da página: o creme `#fdf6ec` ganha uma textura de papel muito leve (ruído SVG `feTurbulence` em `background-image` com opacidade ≤ 0.05, ou um gradiente sutil). Não pode baixar o contraste do texto.
- Seleção de texto, cursor, foco: já existem; conferir que o anel de foco vermelho aparece nos cards e nos botões.

## 4. Movimento reduzido

`@media (prefers-reduced-motion: reduce)`: nenhuma animação nem transição de `rotate/translate` no tema natal (luzes acesas paradas, sem neve, sem balanço, sem entrada). Testar.

## 5. Desempenho

- Tudo em SVG inline e CSS; nenhuma imagem nova pesada na moldura.
- Animar só `opacity`, `transform`/`rotate`/`translate` e `filter` leve nas lâmpadas. Nada de animação em `box-shadow` de lista.
- Neve com no máximo 12 elementos.

## Testes

- `app-files`: com `coverUrl` renderiza `img[data-file-cover]` com `alt=""`; sem `coverUrl` renderiza o ícone como antes.
- `app-shell`: com `nicheTheme="natal"` renderiza a moldura (procurar `data-natal-garland` e `data-natal-village`); sem tema, ou na loja `arquitetura`, não renderiza.
- Os testes atuais continuam passando: `npx vitest run --testTimeout=30000 --hookTimeout=30000`, `npx tsc --noEmit`, `npx eslint` nos arquivos tocados.

## Revisão (executada pelo Claude)

1. Rodar os testes, o tsc e o eslint.
2. Subir o servidor de dev na worktree e olhar a página do produto O Mundo em Detalhes em 390 px e 1280 px, com e sem `prefers-reduced-motion`.
3. Conferir contraste do título, do nome da loja no topo e dos botões; conferir que a moldura não cobre nada clicável.
4. Conferir que um produto de outro nicho (ex.: Aviação) continua igual.
