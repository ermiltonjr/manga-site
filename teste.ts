// Rode com o servidor ligado: bun --env-file=.dev.vars teste.ts
const BASE = 'http://localhost:8787'
const auth = { Authorization: `Bearer ${Bun.env.ADMIN_TOKEN}` }
const imagem = new Uint8Array([1, 2, 3]) // bytes falsos: a rota nao abre a imagem
let falhas = 0

async function espera(nome: string, status: number, caminho: string, init: RequestInit) {
    const res = await fetch(BASE + caminho, init)
    const ok = res.status === status
    if (!ok) falhas++
    console.log(ok ? 'ok   ' : 'FALHA', nome, ok ? '' : `(esperado ${status}, veio ${res.status})`)
}

const post = (body: object, headers: Record<string, string> = auth) =>
    ({ method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
const put = (tipo = 'image/webp') =>
    ({ method: 'PUT', headers: { 'Content-Type': tipo, ...auth }, body: imagem })

const slug = `auto-${Date.now()}` // slug novo a cada rodada, para o teste poder repetir
const pagina = `/api/admin/manga/${slug}/chapters/1/pages/1`

await espera('sem token', 401, '/api/admin/mangas', post({ slug, title: 'Auto' }, {}))
await espera('cria manga', 201, '/api/admin/mangas', post({ slug, title: 'Teste automatico' }))
await espera('manga repetido', 409, '/api/admin/mangas', post({ slug, title: 'Teste automatico' }))
await espera('cria capitulo', 201, '/api/admin/chapters', post({ slug, cap: 1 }))
await espera('capitulo repetido', 200, '/api/admin/chapters', post({ slug, cap: 1 }))
await espera('titulo numerico', 400, '/api/admin/chapters', post({ slug, cap: 2, title: 0 }))
await espera('pagina nova', 201, `${pagina}?w=800&h=1200`, put())
await espera('pagina repetida', 200, `${pagina}?w=900&h=1300`, put())
await espera('largura zero', 400, `${pagina}?w=0&h=1200`, put())
await espera('tipo errado', 400, `${pagina}?w=800&h=1200`, put('text/plain'))
await espera('capitulo inexistente', 404, `/api/admin/manga/${slug}/chapters/999/pages/1?w=800&h=1200`, put())
await espera('imagem salva', 200, `/img/${slug}/1/1`, {})

console.log(falhas ? `${falhas} falha(s)` : 'tudo certo')
process.exit(falhas ? 1 : 0)
