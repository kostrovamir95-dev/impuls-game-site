import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { root, output, assets, filename, suffixes, validateRelease } from '../scripts/lib.mjs'

test('Релиз 6.2.0 содержит все четыре настоящих файла с верными SHA-256', async () => {
  const release = await validateRelease()
  assert.equal(release.version, '6.2.0')
  assert.equal(Object.keys(release.files).length, 4)
})

test('HTML содержит рабочие ссылки даже при отключённом JavaScript', async () => {
  const html = await readFile(path.join(root, 'index.html'), 'utf8')
  const links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1])
  for (const link of links) {
    if (link.startsWith('#')) {
      assert.ok(html.includes(`id="${link.slice(1)}"`), `Не найден якорь ${link}`)
      continue
    }
    const target = link.split('#')[0]
    await readFile(path.join(root, target))
  }
  for (const platform of Object.keys(suffixes)) {
    assert.ok(html.includes(`href="downloads/${filename('6.2.0', platform)}"`))
  }
  assert.ok(!html.includes('6.0.0'))
  assert.ok(html.includes('id="ios-warning"'))
})

test('Манифест браузера совпадает с проверенными файлами', async () => {
  const release = await validateRelease()
  const script = await readFile(path.join(root, 'releases.js'), 'utf8')
  const actual = vm.runInNewContext(script + '\nJSON.stringify(releases)')
  assert.equal(actual, JSON.stringify(release.files))
})

test('Сборка включает только сайт и файлы выбранной версии', async () => {
  const release = await validateRelease(output)
  const entries = await readdir(output)
  assert.deepEqual(entries.sort(), [...assets, 'downloads', 'releases.json'].sort())
  const binaries = (await readdir(path.join(output, 'downloads'))).sort()
  assert.deepEqual(binaries, [...Object.values(release.files).map(file => file.name), 'SHA256SUMS.txt'].sort())
})

test('Vercel отдаёт статические файлы без функций и принудительного SPA fallback', async () => {
  const config = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'))
  assert.equal(config.outputDirectory, 'public')
  assert.equal(config.buildCommand, 'npm run build')
  assert.ok(!config.rewrites)
  assert.ok(config.headers.some(rule => rule.source === '/downloads/(.*)' &&
    rule.headers.some(header => header.key === 'Content-Disposition' && header.value === 'attachment')))
})

test('Имена файлов не допускают обхода каталогов', () => {
  assert.throws(() => filename('../secret', 'apk'))
  assert.throws(() => filename('6.2.0', '../secret'))
})
