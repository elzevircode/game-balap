import { notice } from './ui.js'
let offer
const installed = matchMedia('(display-mode: standalone)')
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  offer = event
})
window.addEventListener('appinstalled', () => {
  offer = undefined
  document.getElementById('installGame')?.remove()
  notice('Apex Rush sudah terpasang')
})
export function installButton() {
  const button = document.getElementById('installGame')
  if (!button) return
  if (installed.matches) return button.remove()
  button.onclick = async () => {
    if (offer) {
      const prompt = offer
      offer = undefined
      try {
        await prompt.prompt()
        await prompt.userChoice
        return
      } catch {
        /* Browser may have withdrawn its offer. */
      }
    }
    const info = document.createElement('dialog')
    info.className = 'installInfo card'
    info.innerHTML =
      '<div class="stack"><div class="eyebrow">APEX RUSH ・ WEB</div><h2>Pasang di laptop</h2><p>Di Edge atau Chrome, pilih ikon instal di bilah alamat. Di Edge, opsi ini juga ada di menu Aplikasi. Di Chrome, buka menu Simpan dan bagikan lalu pilih Instal halaman sebagai aplikasi.</p><small role="status">Tunggu sampai unduhan untuk mode solo selesai.</small><form method="dialog"><button class="primary">Tutup</button></form></div>'
    info.onclose = () => info.remove()
    document.body.append(info)
    info.showModal()
    const status = info.querySelector('small')
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(() => {
        status.textContent = 'Mode solo siap dimainkan offline. Mabar membutuhkan koneksi.'
      })
    } else status.textContent = 'Gunakan alamat HTTPS game untuk menginstal dan bermain offline.'
  }
}
