'use strict'

const platforms = { exe: 'Windows', deb: 'Linux', apk: 'Android', ipa: 'iOS' }
const ua = navigator.userAgent
const current = /iPad|iPhone/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  ? 'ipa'
  : /Android/.test(ua) ? 'apk'
    : /Windows/.test(ua) ? 'exe'
      : /Linux x86_64/.test(ua) ? 'deb' : ''
const dl = document.querySelector('#primary')
const releaseFiles = typeof releases === 'object' ? releases : {}

// iOS users see the signing warning before choosing their download.
if (releaseFiles[current] && current !== 'ipa') {
  dl.href = 'downloads/' + releaseFiles[current].name
  dl.download = releaseFiles[current].name
  dl.querySelector('span').textContent = 'Скачать для ' + platforms[current]
}

for (const a of document.querySelectorAll('[data-file]')) {
  const key = a.dataset.file
  const file = releaseFiles[key]
  if (!file) continue // Static download links still work without the manifest.
  a.href = 'downloads/' + file.name
  a.download = file.name
  a.querySelector('small').textContent = '.' + key + ' · ' +
    (file.size / 1048576).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' МиБ'
  a.title = 'Скачать ' + file.name + '\nSHA-256: ' + file.sha
  if (key === current) a.dataset.recommended = 'true'
}

let messageTimeout
for (const a of document.querySelectorAll('a[download]')) {
  a.addEventListener('click', () => {
    const toast = document.querySelector('[role="status"]')
    toast.textContent = 'Запрошен файл: ' + (a.download || a.getAttribute('href').split('/').pop())
    toast.hidden = false
    clearTimeout(messageTimeout)
    messageTimeout = setTimeout(() => { toast.hidden = true }, 6000)
  })
}
