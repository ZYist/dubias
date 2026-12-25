import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

// 只在新的隔离目录组装，绝不从当前工作树复制私有设备控制台。
const [snapshot, home] = process.argv.slice(2)
assert(snapshot && home, '用法：node web/scripts/stage-tools.mjs <已核实的线上快照> <工具集仓库>')
const dist = resolve('web/dist')
const dest = 'stage/public/fingerprint'
const read = path => readFileSync(path, 'utf8')
const routes = JSON.parse(read(join(snapshot, 'public/_routes.json')))
if (!routes.include.includes('/api/proxy')) routes.include.push('/api/proxy')
assert.deepEqual(routes, JSON.parse(read(join(home, 'tools/_routes.json'))))
assert(existsSync(join(snapshot, 'functions/device/[[path]].js')) && existsSync(join(snapshot, 'public/assets/nebula-bg.js')))
assert(read(join(dist, 'index.html')).includes('https://tools.yujia.dpdns.org/fingerprint/'))
assert(read(join(dist, 'docs/index.html')).includes('/fingerprint/docs/assets/'))
mkdirSync('stage')
for (const dir of ['functions', 'public']) cpSync(join(snapshot, dir), `stage/${dir}`, {
  recursive: true, filter: path => resolve(path) !== resolve(snapshot, 'public/fingerprint'),
})
for (const file of ['index.html', 'icons/dubias.webp', '_routes.json']) cpSync(join(home, 'tools', file), join('stage/public', file))
cpSync(dist, dest, { recursive: true, filter: path => !['_headers', '_routes.json', '_worker.js'].some(name => path === join(dist, name)) })
const headers = 'stage/public/_headers'
const marker = '# Dubias /fingerprint/'
const other = existsSync(headers) ? read(headers).split(marker)[0].trimEnd() : ''
const rules = read(join(dist, '_headers')).replace(/^\//gm, '/fingerprint/')
writeFileSync(headers, [other, `${marker}\n${rules}`].filter(Boolean).join('\n\n'))
cpSync(join(dist, '_worker.js'), 'stage/functions/_dubias.js')
writeFileSync('stage/functions/api/proxy.js', `import proxy from '../_dubias.js'\nexport const onRequest = ({ request }) => proxy.fetch(request)\n`)
