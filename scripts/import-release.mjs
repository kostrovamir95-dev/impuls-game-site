import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { root, suffixes, filename, sha256, renderManifest } from './lib.mjs'

const version = process.argv[2] || '6.2.0'
const source = path.resolve(process.argv[3] || path.join(root, '../../dist'))
const release = { version, files: {} }

// Validate every source before modifying the site's existing manifest.
for (const platform of Object.keys(suffixes)) {
  const name = filename(version, platform)
  const buffer = await readFile(path.join(source, name))
  if (!buffer.length) throw new Error(`Пустой файл: ${name}`)
  release.files[platform] = { name, size: buffer.length, sha: sha256(buffer) }
}

await mkdir(path.join(root, 'downloads'), { recursive: true })
for (const file of Object.values(release.files)) {
  const destination = path.join(root, 'downloads', file.name)
  if (path.join(source, file.name) !== destination) {
    await copyFile(path.join(source, file.name), destination)
  }
}
await writeFile(path.join(root, 'releases.json'), JSON.stringify(release, null, 2) + '\n')
await writeFile(path.join(root, 'releases.js'), renderManifest(release))
await writeFile(path.join(root, 'downloads/SHA256SUMS.txt'), Object.values(release.files)
  .map(file => `${file.sha}  ${file.name}\n`).join(''))
console.log(`Импортирована версия ${version}: EXE, DEB, APK и IPA.`)
console.log('При смене версии обновите тексты и ссылки в index.html, package.json, .gitignore и vercel.json.')
