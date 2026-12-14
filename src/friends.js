import { validName } from './rooms.js'
import { notice } from './ui.js'
const valid = (code) => typeof code === 'string' && /^[A-F0-9]{12}$/.test(code)
// Opt-in, scoped to one local profile and one server. Codes are for finding a
// driver who shared one, not proof of identity or a login credential.
export function friends(name, origin) {
  const key = 'friends.' + name + '.' + origin
  const data = JSON.parse(localStorage.getItem(key) || 'null') || {
    id: Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase(),
    list: [],
    visible: false,
  }
  let ws,
    ui,
    online = new Map(),
    retry,
    closed = false,
    delay = 1500,
    live = false,
    timeout
  function write() {
    localStorage.setItem(key, JSON.stringify(data))
  }
  function status() {
    if (!ui?.isConnected) return
    ui.querySelector('#visibility').checked = data.visible
    ui.querySelector('#availability').textContent = !data.visible
      ? 'Status disembunyikan'
      : live
        ? 'Terhubung'
        : 'Status belum tersedia'
    ui.querySelector('summary').textContent = 'Teman ・ ' + data.list.length
    const view = ui.querySelector('#friendsList')
    view.replaceChildren()
    for (const f of data.list) {
      const row = document.createElement('div')
      row.className = 'friendRow'
      const label = document.createElement('b')
      label.textContent = f.name || f.code
      label.title = f.code
      const state = document.createElement('span')
      state.className = online.has(f.code) ? 'gold' : 'muted'
      state.textContent = !live ? 'Tidak diketahui' : online.has(f.code) ? 'Online' : 'Offline'
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.textContent = 'Hapus'
      remove.onclick = () => {
        data.list = data.list.filter((e) => e !== f)
        update()
      }
      row.append(label, state, remove)
      view.append(row)
    }
  }
  function update() {
    write()
    if (ws?.readyState === 1)
      ws.send(JSON.stringify({ type: 'presence', id: data.id, name, watch: data.list.map((f) => f.code) }))
    status()
  }
  function offline() {
    clearTimeout(timeout)
    clearTimeout(retry)
    if (ws) {
      ws.onclose = ws.onmessage = ws.onopen = null
      ws.close()
      ws = null
    }
    live = false
    online.clear()
    status()
  }
  function open() {
    if (!data.visible || closed || !navigator.onLine) {
      if (!closed && data.visible) retry = setTimeout(open, 10000)
      return
    }
    offline()
    try {
      ws = new WebSocket(origin.replace(/^http/, 'ws') + '/race')
    } catch {
      return
    }
    ws.onopen = update
    timeout = setTimeout(() => ws?.close(), 8000)
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data)
        if (m.type !== 'presence' || !Array.isArray(m.online)) return
        clearTimeout(timeout)
        delay = 1500
        online = new Map(m.online.filter(([id, n]) => valid(id) && validName(n)))
        live = true
        for (const f of data.list) if (online.has(f.code)) f.name = online.get(f.code)
        write()
        status()
      } catch {
        ws.close()
      }
    }
    ws.onclose = () => {
      offline()
      if (data.visible && !closed) {
        retry = setTimeout(open, delay)
        delay = Math.min(delay * 2, 60000)
      }
    }
  }
  function mount(el) {
    ui = el
    ui.innerHTML =
      '<summary>Teman ・ ' +
      data.list.length +
      '</summary><div class="stack"><label class="check"><input type="checkbox" id="visibility">Tampilkan status online</label><small>Bagikan kode kepada teman di server yang sama. Kode dan daftar disimpan di perangkat ini. Siapa pun yang punya kodemu dapat melihat nama dan status saat fitur aktif.</small><div class="between"><b id="friendCode"></b><small id="availability"></small></div><div class="btnrow"><input id="friendInput" maxlength="12" placeholder="Kode teman" aria-label="Kode teman" autocapitalize="characters"><button class="secondary" id="addFriend">Tambah</button></div><div id="friendsList"></div></div>'
    ui.querySelector('#friendCode').textContent = data.id
    ui.querySelector('#visibility').onchange = (e) => {
      data.visible = e.target.checked
      write()
      if (data.visible) open()
      else offline()
      status()
    }
    ui.querySelector('#addFriend').onclick = () => {
      const input = ui.querySelector('#friendInput')
      const code = input.value.trim().toUpperCase()
      if (!valid(code) || code === data.id) return notice('Masukkan 12 karakter kode teman lain.')
      if (data.list.some((f) => f.code === code)) return notice('Teman sudah terdaftar.')
      if (data.list.length >= 30) return notice('Maksimal 30 teman.')
      data.list.push({ code })
      input.value = ''
      update()
    }
    status()
  }
  write()
  open()
  return {
    origin,
    mount,
    close() {
      closed = true
      offline()
    },
  }
}
