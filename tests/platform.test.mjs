import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { root } from '../scripts/lib.mjs'

const script = await readFile(path.join(root, 'downloads.js'), 'utf8')
const manifest = JSON.parse(await readFile(path.join(root, 'releases.json'), 'utf8'))

function simulate(userAgent, maxTouchPoints = 0, withManifest = true) {
  const makeAnchor = platform => {
    const small = { textContent: '' }
    return {
      dataset: platform ? { file: platform } : {},
      href: '#download', download: '',
      querySelector: () => small,
      addEventListener: () => {},
    }
  }
  const primary = makeAnchor()
  const cards = Object.keys(manifest.files).map(makeAnchor)
  const context = {
    navigator: { userAgent, maxTouchPoints },
    document: {
      querySelector: () => primary,
      querySelectorAll: selector => selector === '[data-file]' ? cards : [],
    },
    setTimeout, clearTimeout,
  }
  if (withManifest) context.releases = manifest.files
  vm.runInNewContext(script, context)
  return { primary, cards }
}

for (const [name, agent, platform, touch] of [
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'exe', 0],
  ['Android', 'Mozilla/5.0 (Linux; Android 14; Pixel)', 'apk', 5],
  ['Linux amd64', 'Mozilla/5.0 (X11; Linux x86_64)', 'deb', 0],
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', 'ipa', 5],
  ['iPad в режиме компьютера', 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', 'ipa', 5],
]) {
  test(`Определение платформы: ${name}`, () => {
    const { primary, cards } = simulate(agent, touch)
    assert.equal(cards.find(card => card.dataset.recommended === 'true').dataset.file, platform)
    if (platform === 'ipa') {
      assert.equal(primary.href, '#download', 'iOS сначала должен увидеть предупреждение о подписи')
      assert.equal(primary.download, '')
    } else {
      assert.equal(primary.download, manifest.files[platform].name)
    }
    assert.equal(cards.length, 4)
    for (const card of cards) assert.ok(card.download.endsWith('.' + card.dataset.file))
  })
}

for (const agent of ['Mozilla/5.0 (Macintosh; Intel Mac OS X)', 'Mozilla/5.0 (X11; Linux aarch64)', 'Unknown']) {
  test(`Не предлагать несовместимую сборку: ${agent}`, () => {
    const { primary, cards } = simulate(agent)
    assert.equal(primary.href, '#download')
    assert.ok(cards.every(card => !card.dataset.recommended))
  })
}

test('Если манифест не загрузился, скрипт не ломает статическую страницу', () => {
  assert.doesNotThrow(() => simulate('Windows', 0, false))
})
