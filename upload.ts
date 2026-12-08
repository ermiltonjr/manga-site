import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

const [pasta, slug, cap, title] = process.argv.slice(2)
const BASE = Bun.env.SITE_URL ?? 'http://localhost:8787'
const auth = { Authorization: `Bearer ${Bun.env.ADMIN_TOKEN}` }

function parar(msg: string): never {
    console.error(msg)
    process.exit(1)
}

if (!pasta || !slug || !Number.isFinite(Number(cap))) parar('uso: upload.ts <pasta> <slug> <capitulo> [titulo]')

const arquivos = (await readdir(pasta))
    .filter((nome) => /\.(webp|jpe?g|png)$/i.test(nome))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
if (!arquivos.length) parar('nenhuma imagem na pasta')

const res = await fetch(`${BASE}/api/admin/chapters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...auth },
    body: JSON.stringify({ slug, cap: Number(cap), title }),
})
if (!res.ok) parar(`capitulo: ${res.status} ${await res.text()}`)

for (const [i, nome] of arquivos.entries()) {
    const bytes = await Bun.file(join(pasta, nome)).bytes()
    const { width, height, format } = await new Bun.Image(bytes).metadata()
    const r = await fetch(`${BASE}/api/admin/manga/${slug}/chapters/${Number(cap)}/pages/${i + 1}?w=${width}&h=${height}`, {
        method: 'PUT',
        headers: { 'Content-Type': `image/${format}`, ...auth },
        body: bytes,
    })
    if (!r.ok) parar(`${nome}: ${r.status} ${await r.text()} (rode de novo para continuar)`)
    console.log(`${i + 1}/${arquivos.length} ${nome} ${width}x${height} -> ${r.status}`)
}