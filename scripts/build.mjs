import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { root, output, assets, validateRelease } from './lib.mjs'

const release = await validateRelease()
const html = await readFile(path.join(root, 'index.html'), 'utf8')
for (const file of Object.values(release.files)) {
  if (!html.includes(`href="downloads/${file.name}"`)) {
    throw new Error(`В HTML отсутствует ссылка на ${file.name}`)
  }
}

// Never recursively delete a directory; refuse stale builds instead.
await mkdir(output, { recursive: true })
const expected = new Set([...assets, 'downloads', 'releases.json'])
for (const entry of await readdir(output)) {
  if (!expected.has(entry)) throw new Error(`Лишний файл в public: ${entry}. Проверьте его вручную.`)
}
await mkdir(path.join(output, 'downloads'), { recursive: true })
const downloads = [...Object.values(release.files).map(file => file.name), 'SHA256SUMS.txt']
for (const entry of await readdir(path.join(output, 'downloads'))) {
  if (!downloads.includes(entry)) throw new Error(`Устаревший файл в public/downloads: ${entry}`)
}
for (const asset of [...assets, 'releases.json']) {
  await copyFile(path.join(root, asset), path.join(output, asset))
}
for (const name of downloads) {
  await copyFile(path.join(root, 'downloads', name), path.join(output, 'downloads', name))
}
console.log(`Сайт собран в public/. Версия ${release.version}, все 4 файла проверены по SHA-256.`)
