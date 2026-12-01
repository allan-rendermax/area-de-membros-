// Base falsa da loja materiais. Só aceita conexões deste computador e nunca acessa Supabase, Payt ou Resend.
// Uso: node scripts/qa-loja-materiais-fixture.mjs [--app | --start]
//   --app   abre também o Next em desenvolvimento; --start usa um build pronto.
//   QA_COVERS_DIR   pasta opcional com kit.webp, metar.webp, e6b.webp e simulados.webp.
// Entrar: /login?as=aluno|admin&next=/materiais   Cenário: /state?scenario=kit|kit1|kit3|bump|mecanico|aviacao|duas|semtrilha|none&mode=grouped|legacy&delay=0..3000
import { spawn } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { basename, join } from 'node:path'

const BACKEND_PORT = Number(process.env.QA_BACKEND_PORT || 54339)
const APP_PORT = Number(process.env.QA_APP_PORT || 3190)
const backend = `http://127.0.0.1:${BACKEND_PORT}`
const app = `http://127.0.0.1:${APP_PORT}`
const secret = 'loja-materiais-fixture-only'
const coversDir = process.env.QA_COVERS_DIR || ''
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const now = '2026-11-30T12:00:00.000Z'

const STORE = { materiais: uid(1), arquitetura: uid(2) }
const users = Object.fromEntries([
  ['aluno', uid(11), 'aluno@example.test'], ['admin', uid(12), 'admin@example.test'], ['semcompra', uid(13), 'semcompra@example.test'],
].map(([key, id, email]) => [key, {
  id, email, aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: now,
}]))
let state = { scenario: 'kit1', mode: 'grouped', delay: 0 }
let pendingLogin = null

const cover = (name) => coversDir ? `${backend}/assets/${name}.webp` : null
const product = (n, store, slug, title, patch = {}) => ({
  id: uid(100 + n), store_id: STORE[store], slug, title, track: '', description: '', cover_url: null, banner_url: null,
  checkout_url: null, student_checkout_url: null, upgrade_checkout_url: null, role: 'front', content_mode: 'sections',
  complementary_product_id: null, is_featured: false, is_published: true, sort_order: n, catalog_visibility: 'contextual',
  editorial_revision: 0, created_at: now, updated_at: now, ...patch,
})
const bump = (n, store, slug, title, coverName, track = '') => product(n, store, slug, title, {
  role: 'orderbump', track, checkout_url: `${backend}/checkout/${slug}`, cover_url: coverName ? cover(coverName) : null,
})
const products = [
  product(1, 'materiais', 'kit', 'Mapa da Aprovação do Piloto Privado', {
    track: 'Aviação', checkout_url: `${backend}/checkout/kit`, cover_url: cover('kit'), description: 'Mais de 150 mapas mentais das 5 matérias da prova e 4 bônus para organizar os estudos.',
  }),
  bump(2, 'materiais', 'metar', 'Caderno de Prática de METAR e TAF', 'metar', 'Aviação'),
  bump(3, 'materiais', 'e6b', 'Computador de Voo E6B Passo a Passo', 'e6b', 'Aviação'),
  bump(4, 'materiais', 'simulados', 'Simulados Visuais da Banca PP', 'simulados', 'Aviação'),
  product(5, 'materiais', 'outra-oferta', 'Outra oferta de teste', { track: 'Estoicismo', checkout_url: `${backend}/checkout/outra-oferta`, description: 'Produto fictício de outro nicho.' }),
  bump(6, 'materiais', 'bump-outra-oferta', 'Bump da outra oferta', null, 'Estoicismo'),
  product(7, 'materiais', 'armadilha-catalogo', 'ARMADILHA: produto de catálogo', { catalog_visibility: 'catalog', checkout_url: `${backend}/checkout/armadilha` }),
  product(8, 'materiais', 'mecanico', 'Mapas Visuais do Mecânico de Manutenção Aeronáutica', { track: '  aviacao ', checkout_url: `${backend}/checkout/mecanico` }),
  bump(9, 'materiais', 'mec-bump', 'Bump do mecânico', null, 'Aviação'),
  product(10, 'materiais', 'sem-trilha', 'Guia sem trilha'),
  product(11, 'materiais', 'armadilha-upsell', 'ARMADILHA: upsell', { track: 'Aviação', role: 'upsell', checkout_url: `${backend}/checkout/armadilha-upsell` }),
  product(12, 'materiais', 'armadilha-sem-link', 'ARMADILHA: sem link', { track: 'Aviação' }),
  product(13, 'materiais', 'armadilha-rascunho', 'ARMADILHA: rascunho', { track: 'Aviação', is_published: false, checkout_url: `${backend}/checkout/armadilha-rascunho` }),
  product(20, 'arquitetura', 'atlas', 'Atlas Visual de Teste', { catalog_visibility: 'catalog', track: 'Atlas Visuais', is_featured: true }),
  bump(21, 'arquitetura', 'kit-obras', 'Kit de Obras de Teste'),
  product(22, 'arquitetura', 'atlas-novo', 'Outro Atlas de Teste', { catalog_visibility: 'catalog', track: 'Atlas Visuais', checkout_url: `${backend}/checkout/atlas-novo` }),
]
const find = (slug) => products.find((row) => row.slug === slug)
const relation = (store, parent, child, order) => ({
  store_id: STORE[store], parent_product_id: find(parent).id, complement_product_id: find(child).id, sort_order: order,
})
const relations = [
  relation('materiais', 'kit', 'metar', 0), relation('materiais', 'kit', 'e6b', 1), relation('materiais', 'kit', 'simulados', 2),
  relation('materiais', 'mecanico', 'mec-bump', 0), relation('materiais', 'outra-oferta', 'bump-outra-oferta', 0), relation('arquitetura', 'atlas', 'kit-obras', 0),
]
const FILES = { kit: ['Mapa da Aprovação do Piloto Privado', 'Bônus 1: Planner de Sessões de Estudo', 'Bônus 2: Folha de Prática de METAR e TAF', 'Bônus 3: Construtor de Perguntas para a Aula', 'Bônus 4: Controle de Progresso da Revisão'] }
const modules = products.map((row, index) => ({
  id: uid(300 + index), product_id: row.id, title: 'Material', sort_order: 0, is_published: true, required_level: 'basic', created_at: now, updated_at: now,
}))
const items = products.flatMap((row, index) => (FILES[row.slug] ?? [row.title]).map((title, order) => ({
  id: uid(1000 + index * 20 + order), module_id: modules[index].id, title, kind: 'arquivo', cover_url: null, sort_order: order, is_published: true, created_at: now,
  url: `${backend}/storage/v1/object/authenticated/arquivos-restritos/${row.slug}/arquivo-secreto-${order}.pdf`,
})))
const offers = products.map((row, index) => ({
  id: uid(700 + index), store_id: row.store_id, payt_product_code: `QA-${row.slug}`, match_type: 'product', checkout_code: null, match_values: [],
  offer_products: [{ product_id: row.id, grant_level: 'complete' }],
}))

const OWNED = {
  kit: ['kit'], kit1: ['kit', 'metar'], kit3: ['kit', 'metar', 'e6b', 'simulados'], bump: ['simulados'],
  mecanico: ['mecanico'], aviacao: ['kit', 'mecanico'], duas: ['kit', 'metar', 'outra-oferta'], semtrilha: ['kit', 'sem-trilha'], none: [],
}
const ownedSlugs = () => [...(OWNED[state.scenario] ?? []), 'atlas', 'kit-obras']

function tables() {
  return {
    stores: [
      { id: STORE.materiais, slug: 'materiais', name: 'Nexus Center', logo_url: null, support_url: null, support_whatsapp: process.env.QA_SUPPORT === 'email' ? null : '5564999999999', login_image_url: null, community_whatsapp_url: null, member_library_mode: state.mode },
      { id: STORE.arquitetura, slug: 'arquitetura', name: 'Arquitetura', logo_url: null, support_url: null, support_whatsapp: '5564999999999', login_image_url: null, community_whatsapp_url: null, member_library_mode: 'grouped' },
    ],
    customers: Object.values(users).map((user) => ({ id: user.id, email: user.email, name: user.email.startsWith('aluno') ? 'Maria Souza' : 'Pessoa Teste', blocked_at: null })),
    member_terms_acceptance: Object.values(users).map((user) => ({ customer_id: user.id, store_id: STORE.arquitetura, accepted_at: now })),
    products, product_complements: relations, offers,
    orders: ownedSlugs().map((slug) => {
      const offer = offers[products.indexOf(find(slug))]
      return { id: uid(900 + products.indexOf(find(slug))), customer_email: users.aluno.email, store_id: offer.store_id, payt_product_code: offer.payt_product_code, offer_id: offer.id, status: 'pago', paid_at: now }
    }),
    modules: modules.map((row) => ({ ...row, items: items.filter((item) => item.module_id === row.id) })),
    items: items.map((item) => {
      const parent = modules.find((row) => row.id === item.module_id)
      return { ...item, modules: { ...parent, products: products.find((row) => row.id === parent.product_id) } }
    }),
    item_access: [], member_progress: [], customer_devices: [], login_attempts: [],
  }
}

function session(user) {
  const issued = Math.floor(Date.now() / 1000)
  const unsigned = [{ alg: 'HS256', typ: 'JWT' }, {
    sub: user.id, email: user.email, aud: 'authenticated', role: 'authenticated', session_id: uid(50), iat: issued, exp: issued + 86400,
  }].map((part) => Buffer.from(JSON.stringify(part)).toString('base64url')).join('.')
  const token = `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`
  return { access_token: token, refresh_token: 'fixture-only', expires_in: 86400, expires_at: issued + 86400, token_type: 'bearer', user }
}
function userFromRequest(request) {
  try {
    const payload = JSON.parse(Buffer.from((request.headers.authorization ?? '').replace('Bearer ', '').split('.')[1], 'base64url').toString())
    return Object.values(users).find((user) => user.id === payload.sub) ?? null
  } catch { return null }
}
async function body(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}') } catch { return {} }
}

const WRITABLE = new Set(['item_access', 'customer_devices'])
const server = createServer(async (request, response) => {
  const url = new URL(request.url, backend)
  const path = url.pathname
  const json = (value, status = 200, headers = {}) => {
    response.writeHead(status, { 'content-type': 'application/json', ...headers })
    response.end(request.method === 'HEAD' ? undefined : JSON.stringify(value))
  }
  const html = (text) => { response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); response.end(text) }
  try {
    if (path === '/state') {
      const next = Object.fromEntries(url.searchParams)
      if ((next.scenario && !OWNED[next.scenario]) || (next.mode && !['grouped', 'legacy'].includes(next.mode))) return json({ message: 'Estado inválido' }, 400)
      const delay = Number(next.delay ?? state.delay)
      if (!(delay >= 0 && delay <= 3000)) return json({ message: 'Atraso inválido' }, 400)
      state = { ...state, ...next, delay }
      return json(state)
    }
    if (path === '/login') {
      const user = users[url.searchParams.get('as') ?? 'aluno']
      const next = url.searchParams.get('next') ?? '/materiais'
      if (!user || !next.startsWith('/') || next.startsWith('//')) return json({ message: 'Login inválido' }, 400)
      const value = `base64-${Buffer.from(JSON.stringify(session(user))).toString('base64url')}`
      const signedAt = Date.now()
      const signature = createHmac('sha256', secret).update(JSON.stringify(['admin-browser-session:v1', signedAt, user.id, uid(50)])).digest('base64url')
      const cookie = (name, content) => `${name}=${content}; Path=/; HttpOnly; SameSite=Lax`
      const cookies = [cookie('sb-127-auth-token', value)]
      if (user === users.admin) cookies.push(cookie('sb-127-admin-auth-token', value), cookie('admin-browser-session', `${signedAt}.${signature}`))
      response.writeHead(302, { 'set-cookie': cookies, location: app + next })
      return response.end()
    }
    if (path.startsWith('/assets/') && coversDir) {
      const bytes = await readFile(join(coversDir, basename(path))).catch(() => null)
      if (!bytes) return json({ message: 'Capa não encontrada' }, 404)
      response.writeHead(200, { 'content-type': 'image/webp' })
      return response.end(bytes)
    }
    if (path.startsWith('/checkout/')) return html('<h1>Checkout simulado</h1><p>Nenhuma compra é feita.</p>')

    if (path === '/auth/v1/.well-known/jwks.json') return json({ keys: [] })
    if (path === '/auth/v1/user') {
      const user = userFromRequest(request)
      return user ? json(user) : json({ code: 401, msg: 'Sessão inválida' }, 401)
    }
    if (path === '/auth/v1/admin/generate_link' && request.method === 'POST') {
      const { email } = await body(request)
      pendingLogin = Object.values(users).find((user) => user.email === email) ?? null
      return pendingLogin
        ? json({ ...pendingLogin, action_link: `${backend}/nao-usado`, email_otp: '000000', hashed_token: 'fixture-only', redirect_to: app, verification_type: 'magiclink' })
        : json({ code: 404, msg: 'Pessoa não encontrada' }, 404)
    }
    if (path === '/auth/v1/verify' && request.method === 'POST') {
      const user = pendingLogin
      pendingLogin = null
      return user ? json(session(user)) : json({ code: 400, msg: 'Token inválido' }, 400)
    }

    const signPrefix = '/storage/v1/object/sign/arquivos-restritos/'
    if (path.startsWith(signPrefix) && request.method === 'POST') return json({ signedURL: `${path.replace('/storage/v1', '')}?token=fixture-only` })
    if (path.startsWith(signPrefix) && url.searchParams.get('token') === 'fixture-only') {
      response.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment' })
      return response.end('%PDF-1.4 arquivo ficticio')
    }
    if (path.startsWith('/storage/')) return json({ message: 'Acesso negado' }, 403)

    if (path === '/rest/v1/rpc/record_login_attempt_atomic') return json(null)
    if (!path.startsWith('/rest/v1/')) return json({ message: 'Endereço desconhecido' }, 404)
    if (state.delay) await new Promise((resolve) => setTimeout(resolve, state.delay))
    const table = path.slice('/rest/v1/'.length)
    if (!['GET', 'HEAD'].includes(request.method)) {
      return WRITABLE.has(table) ? json([], 201) : json({ message: 'A base falsa não aceita esta gravação' }, 405)
    }
    let rows = tables()[table]
    if (!rows) return json({ message: `Tabela desconhecida: ${table}` }, 400)
    for (const [key, value] of url.searchParams) {
      if (['select', 'order', 'limit', 'offset'].includes(key) || key.includes('.')) continue
      if (value.startsWith('eq.')) rows = rows.filter((row) => String(row[key]) === value.slice(3))
      if (value.startsWith('in.(')) {
        const values = value.slice(4, -1).split(',').map((entry) => entry.replace(/^"|"$/g, ''))
        rows = rows.filter((row) => values.includes(String(row[key])))
      }
    }
    const limit = Number(url.searchParams.get('limit'))
    const offset = Number(url.searchParams.get('offset')) || 0
    const total = rows.length
    rows = rows.slice(offset, limit ? offset + limit : undefined)
    const range = { 'content-range': rows.length ? `${offset}-${offset + rows.length - 1}/${total}` : `*/${total}` }
    if ((request.headers.accept ?? '').includes('vnd.pgrst.object')) {
      return rows.length === 1 ? json(rows[0], 200, range) : json({ code: 'PGRST116', details: `The result contains ${rows.length} rows`, message: 'JSON object requested' }, 406)
    }
    return json(rows, 200, range)
  } catch (error) {
    json({ message: error instanceof Error ? error.message : 'Falha na base falsa' }, 500)
  }
})

server.listen(BACKEND_PORT, '127.0.0.1', () => console.log(`Base falsa pronta: ${backend}/login`))

export const fixtureEnv = {
  SUPABASE_URL: backend, NEXT_PUBLIC_SUPABASE_URL: backend,
  SUPABASE_PUBLISHABLE_KEY: 'fixture-only', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'fixture-only', SUPABASE_SECRET_KEY: 'fixture-only',
  PAYT_INTEGRATION_KEY: 'fixture-only', RESEND_API_KEY: 'fixture-only', EMAIL_FROM: 'Teste <teste@example.test>', EMAIL_REPLY_TO: '',
  APP_URL: app, ADMIN_EMAILS: users.admin.email, DEFAULT_STORE_SLUG: 'arquitetura', LOGIN_GUARD_SECRET: secret,
  TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: '', TELEGRAM_BOT_TOKEN: '', CRON_SECRET: '', NEXT_TELEMETRY_DISABLED: '1',
}

const command = process.argv.includes('--start') ? 'start' : process.argv.includes('--app') ? 'dev' : null
if (command) {
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', command, '--hostname', '127.0.0.1', '--port', String(APP_PORT)], {
    stdio: 'inherit', env: { ...process.env, ...fixtureEnv },
  })
  const stop = () => { child.kill(); server.close() }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
  child.on('exit', () => server.close())
}
