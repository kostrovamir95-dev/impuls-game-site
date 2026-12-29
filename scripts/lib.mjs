import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const output = path.join(root, 'public')
export const suffixes = {
  exe: 'windows_x64.exe',
  deb: 'amd64.deb',
  apk: 'android.apk',
  ipa: 'ios_arm64_unsigned.ipa',
}

export const assets = [
  'index.html', 'game.css', 'downloads.js', 'gallery.js', 'releases.js',
  'badge.svg', 'platforms.svg', 'Manrope.ttf', 'Oswald.ttf',
  'OFL-manrope.txt', 'OFL-oswald.txt', 'title.webp', 'start65.webp',
  'valley.webp', 'pilot.webp', 'squad.webp', 'start37.webp',
  'intercept16.webp', 'start4.webp', 'outfit1.webp', '404.html', 'robots.txt',
]

export function filename(version, platform) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Неверный номер версии')
  if (!Object.hasOwn(suffixes, platform)) throw new Error('Неизвестная платформа')
  return `impuls-range_${version}_${suffixes[platform]}`
}

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

export async function validateRelease(directory = root) {
  const release = JSON.parse(await readFile(path.join(directory, 'releases.json'), 'utf8'))
  if (Object.keys(release.files).sort().join(',') !== 'apk,deb,exe,ipa') {
    throw new Error('В релизе должны быть ровно четыре платформы')
  }
  const sums = []
  for (const platform of Object.keys(suffixes)) {
    const file = release.files[platform]
    if (file.name !== filename(release.version, platform)) {
      throw new Error(`Неверное имя файла для ${platform}`)
    }
    const fullPath = path.join(directory, 'downloads', file.name)
    const info = await stat(fullPath)
    if (!info.isFile() || info.size === 0 || info.size !== file.size) {
      throw new Error(`Размер файла не совпадает: ${file.name}`)
    }
    if (sha256(await readFile(fullPath)) !== file.sha) {
      throw new Error(`Контрольная сумма не совпадает: ${file.name}`)
    }
    sums.push(`${file.sha}  ${file.name}\n`)
  }
  const checksums = await readFile(path.join(directory, 'downloads/SHA256SUMS.txt'), 'utf8')
  if (checksums !== sums.join('')) throw new Error('SHA256SUMS.txt не соответствует релизу')
  const browserManifest = await readFile(path.join(directory, 'releases.js'), 'utf8')
  if (browserManifest !== renderManifest(release)) throw new Error('releases.js не соответствует releases.json')
  return release
}

export function renderManifest(release) {
  return 'const releases = ' + JSON.stringify(release.files, null, 2) + ';\n'
}
