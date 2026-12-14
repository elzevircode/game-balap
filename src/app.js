import { friends } from './friends.js'
import { installButton } from './install.js'
import { asset } from './assets.js'
import directory from '../online.json'
import { appLink, cloudOrigin, discover, readLink } from './online.js'
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import QRCode from 'qrcode'
import { scanner, invitation } from './qr.js'
import { tracks, routes, road, levels, cars, paints, ride, single, ranks } from './game.js'
import { validName, createHub } from './rooms.js'
import { startAudio, tone, toggle, quiet, horn, fanfare, soundtrack, soundMix, audition } from './audio.js'
import { showroom, prepareVehicles } from './graphics.js'
import { play } from './play.js'
import { $, icon, btn, round, eyebrow, select, check, notice, time } from './ui.js'

const view = $('#view'),
  android = window.ApexLAN,
  pages =
    location.hostname === 'elzevircode.github.io' ||
    location.hostname.endsWith('.netlify.app') ||
    !!document.querySelector('meta[name="apex-host"]'),
  standalone =
    !!window.apexFiles ||
    location.protocol === 'file:' ||
    (location.hostname === '127.0.0.1' && location.port === '38541'),
  webServer = standalone || pages ? directory.server : location.origin,
  invite = new URLSearchParams(location.search)
let player = localStorage.apexUser || sessionStorage.apexUser,
  car,
  slide = 0,
  cleanup,
  choice = 0,
  level = 2,
  traffic = false,
  soloMode = 'race'
let opts = {
  fps: 60,
  res: android || navigator.maxTouchPoints ? 90 : 100,
  control: 'auto',
  mirror: false,
  size: 72,
  inset: 4,
  bottom: 7,
  pov: 0,
  blur: true,
  engineVol: 88,
  effectsVol: 72,
  musicVol: 60,
}
const defaults = { ...opts }
const carKey = () => 'car.' + player,
  prefKey = () => 'pref.' + player
const account = (name) => 'pilot.' + name.toLowerCase()
const get = (key, def) => JSON.parse(localStorage.getItem(key) || 'null') ?? def
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const slides = ['apex', 'night', 'red']
const pad = (i) => String(i).padStart(2, '0')
let pending = invite.get('room') || '',
  inviteServer = pending && !android ? webServer : ''
function launchLink(room = pending) {
  const link = appLink(webServer, room)
  if (!link || android || standalone) return ''
  return '<a class="apkLink" href="' + link + '">Buka di APK</a>'
}
function acceptInvitation() {
  const link = readLink(android.takeInvitation?.())
  if (!link) return
  if (socket || live || localHost) return notice('Keluar dari balapan sebelum membuka undangan.')
  pending = link.room
  inviteServer = link.server
  if (player && car) multi()
}
let social,
  custom = ''
const defaultServer = () =>
  android
    ? discover(localStorage.onlineServer || localStorage.server || directory.server)
    : Promise.resolve(webServer)

let screenId
function render(html, mode = 'panel', screen = mode) {
  const same = screenId === screen,
    y = window.scrollY
  screenId = screen
  cleanup?.()
  cleanup = null
  document.body.className = mode
  view.innerHTML = html
  if (!same) {
    view.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 230 })
    document.scrollingElement.scrollTop = 0
  } else if (window.scrollY !== y) document.scrollingElement.scrollTop = y
  header()
}
function header() {
  $('#head').innerHTML =
    (player
      ? '<div class="status">' + icon('user') + player + '</div>'
      : '<div class="status"><i class="dot ' +
        (navigator.onLine ? '' : 'off') +
        '"></i>' +
        (navigator.onLine ? 'Online' : 'Offline') +
        '</div>') +
    round(quiet() ? 'mute' : 'sound', quiet() ? 'Aktifkan audio' : 'Matikan audio', 'sound') +
    round('full', 'Layar penuh')
  $('#sound').onclick = () => {
    toggle()
    header()
  }
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notice('Gunakan mode layar penuh dari peramban.')
    }
  }
}
window.ononline = window.onoffline = header
document.addEventListener(
  'pointerdown',
  (e) => {
    startAudio()
    if (e.target.closest('button')) tone(680, 0.065, 'sine', 0.09)
  },
  true,
)
document.addEventListener('keydown', startAudio, { once: true })
function shell(title, content, back = menu, tag = 'Apex Rush') {
  render(
    '<div class="shell"><button class="back" id="back">' +
      icon('back') +
      ' Kembali</button><div class="sectionTitle">' +
      eyebrow(tag) +
      '<h2>' +
      title +
      '</h2></div>' +
      content +
      '</div>',
    'panel',
    title.split(' • ')[0],
  )
  $('#back').onclick = () => back()
}
function home(html) {
  render(
    '<div class="home"><section class="access">' +
      html +
      '</section></div><div class="showcase"></div><footer class="foot"><div class="row"><span>Developed by <b>Peter</b></span><span>v3.1</span></div>' +
      (android || standalone
        ? ''
        : '<div class="row downloads"><button id="installGame">' +
          icon('download') +
          'Pasang di laptop</button><a class="exeLink" href="https://raw.githubusercontent.com/elzevircode/game-balap/main/release/ApexRush.exe" download>' +
          icon('download') +
          ' EXE</a><a href="' +
          (pages
            ? 'https://raw.githubusercontent.com/elzevircode/game-balap/main/release/ApexRush.apk'
            : './ApexRush.apk') +
          '" download>' +
          icon('download') +
          ' Android</a></div>') +
      '</footer>',
    'front',
    html.includes('id="solo"') ? 'menu' : 'auth',
  )
  installButton()
  if (!android && !standalone) {
    $('.exeLink').title = 'EXE belum ditandatangani. Lihat Code signing policy'
    $('.foot').insertAdjacentHTML(
      'beforeend',
      '<a class="policyLink" href="https://github.com/elzevircode/game-balap/blob/main/desktop/WINDOWS.md#code-signing-policy" target="_blank" rel="noopener">Code signing policy</a>',
    )
  }
  if (launchLink()) $('.foot').insertAdjacentHTML('beforeend', launchLink())
  showcase(0)
}
function showcase(step) {
  slide = (slide + 3 + step) % 3
  $('#scenery').style.setProperty('--bg', 'url(' + asset('art/' + slides[slide] + '.webp') + ')')
  $('.showcase').innerHTML =
    '<div class="caption"><div class="tag"><strong>' +
    pad(slide + 1) +
    '</strong>' +
    slides.map((_, i) => '<i class="' + (i === slide ? 'on' : '') + '"></i>').join('') +
    '03</div><h3>' +
    cars[slide][0].replace(/ (\S+)$/, ' <em>$1</em>') +
    '</h3><div class="specs">' +
    cars[slide][1] +
    ' KM/J <i></i> ' +
    ['3.8L V8', '8.0L W16', '3.9L V8'][slide] +
    ' <i></i> TWIN TURBO</div></div><div class="row">' +
    round('left', 'Mobil sebelumnya', 'prev') +
    round('right', 'Mobil berikutnya', 'next') +
    '</div>'
  $('#prev').onclick = () => showcase(-1)
  $('#next').onclick = () => showcase(1)
}
async function digest(pass, salt) {
  return bytesToHex(await pbkdf2Async(sha256, pass, salt, { c: 120000, dkLen: 32 }))
}
function auth(register = false) {
  const title = register ? 'Daftar' : 'Masuk'
  home(
    eyebrow('Supercar racing') +
      '<h1>' +
      (register ? 'Buat akun' : 'Selamat datang') +
      '<em>.</em></h1><div class="tabs"><button id="login" class="' +
      (!register ? 'active' : '') +
      '">Masuk</button><button id="register" class="' +
      (register ? 'active' : '') +
      '">Daftar</button></div>' +
      '<form id="access" class="stack"><label class="field"><span>Nama pengguna</span><div class="loginField">' +
      icon('user') +
      '<input required id="username" maxlength="16" placeholder="Masukkan nama pengguna" autocomplete="username" autocapitalize="none"></div></label>' +
      '<label class="field"><span>Kata sandi</span><div class="loginField">' +
      icon('lock') +
      '<input required type="password" id="password" maxlength="128" placeholder="' +
      (register ? 'Minimal 6 karakter' : 'Masukkan kata sandi') +
      '" autocomplete="' +
      (register ? 'new-password' : 'current-password') +
      '"><button type="button" id="eye" aria-label="Tampilkan kata sandi">' +
      icon('eye') +
      '</button></div></label>' +
      (register
        ? '<small>Akun tersimpan di perangkat ini untuk bermain offline.</small>'
        : check('remember', 'Ingat saya', false)) +
      btn('submitBtn', title) +
      '</form>',
  )
  $('#login').onclick = () => {
    if (register) auth()
  }
  $('#register').onclick = () => {
    if (!register) auth(true)
  }
  $('#eye').onclick = () => {
    let input = $('#password'),
      hidden = input.type === 'password'
    input.type = hidden ? 'text' : 'password'
    $('#eye').innerHTML = icon(hidden ? 'hide' : 'eye')
  }
  $('#access').onsubmit = async (e) => {
    e.preventDefault()
    const name = $('#username').value.trim(),
      pass = $('#password').value
    if (!validName(name)) return notice('Gunakan 3–16 huruf, angka, atau garis bawah.')
    if (pass.length < 6) return notice('Kata sandi minimal 6 karakter.')
    const key = account(name),
      data = get(key, null)
    if (register && data) return notice('Nama sudah terdaftar di perangkat ini.')
    if (!register && !data) return notice('Akun belum ada di perangkat ini. Pilih Daftar.')
    const submit = $('#submitBtn')
    submit.disabled = true
    try {
      const salt = data?.salt || bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
      const hash = await digest(pass, salt)
      if (!submit.isConnected) return
      if (register) save(key, { name, salt, hash })
      else if (hash !== data.hash) return notice('Kata sandi salah.')
      player = data?.name || name
      sessionStorage.apexUser = player
      if ($('#remember')?.checked) localStorage.apexUser = player
      enter()
    } finally {
      submit.disabled = false
    }
  }
}
function enter() {
  prepareVehicles()
  car = get(carKey(), ride(slide))
  const saved = get(prefKey(), {})
  opts = { ...defaults, ...saved }
  if (defaults.res === 90 && !saved.mobileV3 && opts.res === 100) opts.res = 90
  soundMix(opts)
  defaultServer().then((base) => {
    if (player && base && !social) social = friends(player, base)
  })
  if (pending || inviteServer) return multi()
  menu()
}
function menu() {
  leave()
  soundtrack('paddock')
  home(
    '<div class="menu">' +
      eyebrow('Garasi  /  ' + pad(car.id + 1)) +
      '<h1>' +
      cars[car.id][0] +
      '</h1><div class="driverPaint"><i style="background:' +
      car.paint +
      '"></i>' +
      cars[car.id][1] +
      ' KM/J　/　' +
      tracks.length +
      ' LINTASAN</div><div class="stack">' +
      btn('solo', '<span>Solo<small>Latihan dan duel AI</small></span>', 'flag') +
      btn('multi', '<span>Multiplayer<small>Online dan hotspot</small></span>', 'people', 'secondary') +
      '<div class="btnrow">' +
      btn('garageBtn', 'Garasi', 'car', 'secondary') +
      btn('prefs', 'Pengaturan', 'settings', 'secondary') +
      '</div><button class="back" id="logout">' +
      icon('logout') +
      ' Keluar akun</button></div></div>',
  )
  document.body.classList.add('paddock')
  $('#solo').onclick = solo
  $('#multi').onclick = () => multi()
  $('#garageBtn').onclick = garage
  $('#prefs').onclick = settings
  $('#logout').onclick = () => {
    social?.close()
    social = null
    custom = ''
    delete localStorage.apexUser
    delete sessionStorage.apexUser
    player = null
    auth()
  }
}
function settings() {
  const channels = {
    engineVol: 'Mesin & knalpot',
    effectsVol: 'Efek & lawan',
    musicVol: 'Musik lobi & podium',
  }
  const levels = Object.entries(channels)
    .map(
      ([id, name]) =>
        '<label class="field mixRow">' +
        name +
        '<output id="' +
        id +
        'Value">' +
        opts[id] +
        '%</output><input type="range" min="0" max="100" id="' +
        id +
        '" value="' +
        opts[id] +
        '"></label>',
    )
    .join('')
  const numbers = (arr, s) => arr.map((n) => [n, n + s])
  shell(
    'Pengaturan',
    '<div class="split"><div class="card stack"><h3>Kontrol</h3>' +
      select(
        'control',
        'Jenis setir',
        [
          ['auto', 'Otomatis • tombol di HP'],
          ['buttons', 'Tombol sentuh'],
          ['analog', 'Analog'],
          ['keys', 'Keyboard'],
        ],
        opts.control,
      ) +
      check('mirror', 'Tukar sisi setir dan pedal', opts.mirror) +
      '<label class="field">Ukuran tombol<input type="range" id="size" min="48" max="96" value="' +
      opts.size +
      '"></label><label class="field">Posisi vertikal<input type="range" id="bottom" min="3" max="33" value="' +
      opts.bottom +
      '"></label><label class="field">Jarak dari tepi<input type="range" id="inset" min="1" max="13" value="' +
      opts.inset +
      '"></label><p>W / ↑ gas, S / ↓ rem, spasi atau Shift + belok untuk drift, A D / ← → belok, C kamera, tahan B untuk melihat belakang, H klakson, Esc menu. Geser dan tahan layar untuk mengitari mobil. Tahan gas, drift, dan belok penuh selama setengah detik untuk putaran 360°.</p></div><div class="card stack"><h3>Tampilan</h3>' +
      select('fps', 'Batas FPS', numbers([24, 30, 45, 60, 90, 120, 144], ' FPS'), opts.fps) +
      select(
        'res',
        'Resolusi render',
        [
          [50, 'Hemat • 50%'],
          [75, 'Seimbang • 75%'],
          [90, 'Adaptif • hingga Full HD'],
          [100, 'Full HD • 1080p tetap'],
          [150, 'Ultra • hingga 4K'],
        ],
        opts.res,
      ) +
      select(
        'pov',
        'Kamera awal',
        ['Kejar', 'Jauh', 'Kokpit', 'Kap mesin', 'Lihat belakang'].map((s, i) => [i, s]),
        opts.pov,
      ) +
      check('blur', 'Motion blur saat melaju', opts.blur) +
      '<h3>Audio</h3>' +
      levels +
      btn('listen', 'Tes suara mesin', 'sound', 'secondary') +
      btn('save', 'Simpan') +
      '</div></div>',
  )
  for (const key in channels)
    $('#' + key).oninput = (e) => {
      $('#' + key + 'Value').textContent = e.target.value + '%'
      soundMix({ [key]: Number(e.target.value) })
    }
  cleanup = () => soundMix(opts)
  $('#listen').onclick = (e) => audition(car.id, e.currentTarget)
  $('#save').onclick = () => {
    for (const key in defaults) {
      const el = $('#' + key)
      opts[key] = el.type === 'checkbox' ? el.checked : key === 'control' ? el.value : +el.value
    }
    save(prefKey(), { ...opts, mobileV3: true })
    menu()
    notice('Pengaturan disimpan.')
  }
}
function displayCar(p) {
  cleanup?.()
  cleanup = null
  try {
    cleanup = showroom($('#garage'), p)
  } catch (e) {
    console.error(e)
    notice('WebGL 2 diperlukan untuk tampilan 3D.')
  }
}
function garage() {
  let spec = { ...car }
  function refresh() {
    shell(
      'Garasi',
      '<div class="split"><div class="stack"><div id="garage"></div><div class="between"><h2>' +
        cars[spec.id][0] +
        '</h2><span class="gold">' +
        cars[spec.id][1] +
        ' km/j</span></div><p>Geser mobil untuk memutar tampilan.</p>' +
        btn('listen', 'Tes suara mesin', 'sound', 'secondary') +
        '</div><div class="card stack">' +
        select(
          'model',
          'Koleksi • ' + cars.length + ' mobil',
          cars.map((c, i) => [i, c[0]]),
          spec.id,
        ) +
        '<h3>Cat bodi</h3><div class="chips">' +
        paints
          .map(
            (c) =>
              '<button class="swatch ' +
              (spec.paint === c ? 'selected' : '') +
              '" aria-label="' +
              c +
              '" style="background:' +
              c +
              '" data-paint="' +
              c +
              '"></button>',
          )
          .join('') +
        '</div><div class="chips">' +
        Object.entries({ paint: 'Bodi', rim: 'Pelek', trim: 'Aksen', glass: 'Kaca', light: 'Lampu' })
          .map(
            ([key, t]) =>
              '<label class="picker"><input type="color" id="' +
              key +
              '" value="' +
              spec[key] +
              '">' +
              t +
              '</label>',
          )
          .join('') +
        '</div>' +
        check('wing', 'Sayap belakang', spec.wing) +
        check('stripe', 'Garis balap', spec.stripe) +
        btn('save', 'Pakai mobil') +
        '</div></div>',
    )
    displayCar(spec)
    $('#listen').onclick = (e) => audition(spec.id, e.currentTarget)
    $('#model').onchange = (e) => {
      spec = ride(+e.target.value)
      refresh()
    }
    for (const el of document.querySelectorAll('[data-paint]'))
      el.onclick = () => {
        spec.paint = el.dataset.paint
        $('#paint').value = spec.paint
        document.querySelectorAll('[data-paint]').forEach((b) => b.classList.toggle('selected', b === el))
        displayCar(spec)
      }
    for (const key in spec)
      if (key !== 'id')
        $('#' + key).onchange = (e) => {
          spec[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value
          if (key === 'paint')
            document
              .querySelectorAll('[data-paint]')
              .forEach((b) => b.classList.toggle('selected', b.dataset.paint === spec.paint))
          displayCar(spec)
        }
    $('#save').onclick = () => {
      car = spec
      save(carKey(), car)
      if (car.id < 3) slide = car.id
      menu()
      notice(cars[car.id][0] + ' dipilih')
    }
  }
  refresh()
}
const outlines = tracks.map(([, , length], i) => {
  const points = Array.from({ length: 86 }, (_, j) => [j * 2, 27 + road(i, (length * j) / 85) * 0.184])
    .map(([x, y]) => x + ',' + y.toFixed(1))
    .join(' ')
  return (
    '<svg aria-hidden="true" class="routeShape" viewBox="0 0 172 54"><polyline fill="none" stroke="' +
    routes[i][1] +
    '" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" points="' +
    points +
    '"/></svg>'
  )
})
const tiles = (index, votes = []) =>
  '<div class="grid">' +
  tracks
    .map(
      ([title, place, length], i) =>
        '<button class="track ' +
        (index === i ? 'selected' : '') +
        '" style="background-image:linear-gradient(0deg,#050911ef,transparent 92%),url(' +
        asset('art/thumb' + i + '.webp') +
        ')" data-track="' +
        i +
        '">' +
        outlines[i] +
        '<span class="kicker gold">' +
        pad(i + 1) +
        (votes.length ? ' • ' + votes.filter((v) => v === i).length + ' suara' : '') +
        '</span><h3>' +
        title +
        '</h3><small>' +
        place +
        ' ・ ' +
        length / 1000 +
        ' km</small></button>',
    )
    .join('') +
  '</div>'
const bindTiles = (fn) =>
  document.querySelectorAll('[data-track]').forEach((el) => (el.onclick = () => fn(+el.dataset.track)))
function solo() {
  shell(
    'Balap solo',
    '<div class="stack"><div class="between btnrow"><h3>Atur balapan</h3>' +
      btn('quick', 'Cari lawan online', 'people', 'secondary') +
      '</div><div class="raceModes">' +
      [
        ['race', 'Balap AI', '7 lawan • kontak aktif'],
        ['ghost', 'Tanpa kontak', 'Lewati lawan tanpa benturan'],
        ['practice', 'Latihan sendiri', 'Jalan kosong • tanpa AI'],
      ]
        .map(
          ([id, label, detail]) =>
            '<button data-mode="' +
            id +
            '" aria-pressed="' +
            (id === soloMode) +
            '"><b>' +
            label +
            '</b><small>' +
            detail +
            '</small></button>',
        )
        .join('') +
      '</div><div id="opponents" class="between btnrow"><div class="chips">' +
      levels
        .map(
          (s, i) =>
            '<button class="chip ' +
            (level === i ? 'selected' : '') +
            '" data-level="' +
            i +
            '">' +
            s +
            '</button>',
        )
        .join('') +
      '</div>' +
      check('traffic', 'Tambah lalu lintas', traffic) +
      '</div><h3>' +
      tracks.length +
      ' lintasan</h3>' +
      tiles(choice) +
      '<div class="between playbar"><div><small id="selection"></small><h3>' +
      cars[car.id][0] +
      '</h3></div>' +
      btn('drive', 'Mulai balap') +
      '</div></div>',
  )
  $('.shell').classList.add('soloSetup')
  function selected() {
    $('#opponents').hidden = soloMode === 'practice'
    $('#selection').textContent =
      tracks[choice][0] + ' • ' + (soloMode === 'practice' ? 'Latihan sendiri' : levels[level])
    document
      .querySelectorAll('[data-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === soloMode))
  }
  for (const b of document.querySelectorAll('[data-mode]'))
    b.onclick = () => {
      soloMode = b.dataset.mode
      selected()
    }
  selected()
  document.querySelectorAll('[data-level]').forEach(
    (b) =>
      (b.onclick = () => {
        $('.chip.selected').classList.remove('selected')
        b.classList.add('selected')
        level = +b.dataset.level
        selected()
      }),
  )
  bindTiles((i) => {
    $('.track.selected').classList.remove('selected')
    choice = i
    $('[data-track="' + i + '"]').classList.add('selected')
    selected()
  })
  $('#traffic').onchange = (e) => (traffic = e.target.checked)
  $('#drive').onclick = () =>
    launch(
      single(
        {
          track: choice,
          level,
          traffic,
          practice: soloMode === 'practice',
          ghost: soloMode === 'ghost',
          equal: false,
          limit: 180,
        },
        { ...car, name: player },
      ),
      false,
    )
  $('#quick').onclick = async (e) => {
    const button = e.currentTarget
    button.disabled = true
    const base = custom || (await defaultServer())
    if (!button.isConnected) return
    button.disabled = false
    if (!base) return multi('quick')
    connect({ type: 'quick' }, base)
  }
}
let retry,
  socket,
  ping,
  heartbeat,
  live,
  scan,
  hostTimer,
  localHost = false,
  serverURL
function leave() {
  clearTimeout(retry)
  if (scan) scan.getTracks().forEach((t) => t.stop())
  scan = null
  live?.close()
  live = null
  clearInterval(heartbeat)
  clearInterval(hostTimer)
  if (socket) {
    socket.onopen = socket.onclose = socket.onmessage = null
    socket.close()
    socket = null
  }
  if (localHost) {
    android.stop()
    localHost = false
    window.lanEvent = () => {}
  }
}
function send(type, fields = {}) {
  if (socket?.readyState === 1) socket.send(JSON.stringify({ type, ...fields }))
}
function address(value) {
  const u = new URL(value.includes('://') ? value : 'http://' + value)
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) throw Error()
  return u.origin
}
function multi(mode = '') {
  leave()
  const code = pending
  pending = ''
  const chosen = inviteServer
  inviteServer = ''
  shell(
    mode === 'quick' ? 'Cari lawan' : 'Multiplayer',
    '<div class="stack"><div class="card stack"><h3>Balap online</h3><p id="connection">Mencari server…</p>' +
      launchLink(code) +
      '<details id="advanced"><summary>Tambah server sendiri atau LAN</summary><label class="field">Alamat server<input id="server" type="url" placeholder="http://192.168.1.2:3000"></label><small>Untuk hotspot, gunakan QR atau alamat LAN dari host.</small><div class="btnrow"><button id="probe" class="secondary">Cek &amp; gunakan</button><button id="default" class="secondary">Otomatis</button></div></details><details id="friends"></details>' +
      btn('quick', 'Cari lawan acak', 'people', 'secondary') +
      '</div><div class="split"><div class="card stack"><h3>Buat room</h3><p>2–10 pembalap • ' +
      cars[car.id][0] +
      '</p>' +
      select(
        'limit',
        'Batas waktu',
        [60, 90, 120, 180, 300].map((n) => [n, n + ' detik']),
        120,
      ) +
      check('equal', 'Samakan performa mobil', true) +
      check('traf', 'Tambah lalu lintas', false) +
      check('ghost', 'Tanpa kontak antarpemain', false) +
      btn('create', 'Buat room') +
      (android ? btn('lan', 'Host hotspot', 'people', 'secondary') : '') +
      '</div><div class="card stack"><h3>Gabung room</h3><input id="code" type="text" placeholder="Kode atau tautan undangan" autocapitalize="characters">' +
      btn('join', 'Gabung') +
      btn('scan', 'Pindai QR', 'cam', 'secondary') +
      '<button id="gallery">Pilih gambar QR</button><input type="file" id="photo"  accept="image/*" hidden><small id="inviteInfo" role="status"></small><video id="video" playsinline muted hidden></video></div></div></div>',
  )
  const field = $('#server'),
    info = $('#connection')
  let loading = true,
    lookup,
    selected = '',
    probe
  const automatic = defaultServer()
  function checkCompatibility(base, manual = false) {
    if (probe) {
      probe.onclose = null
      probe.onmessage = null
      probe.close()
    }
    if (!base) return
    info.textContent = 'Memeriksa koneksi…'
    let conn
    try {
      conn = new WebSocket(base.replace(/^http/, 'ws') + '/race')
    } catch {
      info.textContent = 'Alamat tak dapat dibuka. Periksa HTTPS atau jaringan.'
      return
    }
    probe = conn
    const timeout = setTimeout(() => conn.close(), 6000)
    conn.onopen = () => conn.send(JSON.stringify({ type: 'check' }))
    conn.onclose = () => {
      clearTimeout(timeout)
      info.textContent = 'Server belum merespons. Solo offline tetap tersedia.'
    }
    conn.onmessage = (e) => {
      clearTimeout(timeout)
      conn.onclose = null
      conn.close()
      let result
      try {
        result = JSON.parse(e.data)
      } catch {}
      if (result?.type !== 'compatibility' || result.game !== 'apex-rush' || result.version !== 3) {
        info.textContent = 'Versi server tidak cocok. Gunakan paket server 3.1.'
        return
      }
      if (manual) {
        custom = base
        selectServer(base)
      }
      info.textContent =
        base === custom ? 'Server sendiri terhubung • versi cocok' : 'Terhubung • versi cocok'
    }
  }
  function selectServer(base) {
    loading = false
    selected = base
    field.value = custom || ''
    if (!base) {
      info.textContent = 'Server belum tersedia.'
      return
    }
    if (base !== social?.origin) {
      social?.close()
      social = friends(player, base)
    }
    social.mount($('#friends'))
  }
  function changeServer(base) {
    selectServer(base)
    checkCompatibility(base)
  }
  cleanup = () => {
    stopScanner()
    delete window.qrResult
    if (probe) {
      probe.onclose = probe.onmessage = null
      probe.close()
    }
  }
  if (chosen || custom || !android) changeServer(chosen || custom || webServer)
  else
    lookup = automatic.then((base) => {
      if (field.isConnected && loading) changeServer(base)
    })
  if (custom) $('#advanced').open = true
  $('#probe').onclick = () => {
    try {
      loading = false
      checkCompatibility(address(field.value.trim()), true)
    } catch {
      notice('Masukkan alamat server yang valid.')
    }
  }
  $('#default').onclick = async () => {
    custom = ''
    const base = await automatic
    if (field.isConnected) {
      $('#advanced').open = false
      changeServer(base)
    }
  }
  async function online(msg) {
    if (loading) {
      info.textContent = 'Menunggu alamat server…'
      await lookup
      if (!field.isConnected) return
    }
    if (!selected) {
      $('#advanced').open = true
      return notice('Server online belum aktif. Anda masih bisa bermain lewat hotspot.')
    }
    connect(msg, selected)
  }
  $('#code').value = code
  if (code) $('#code').focus({ preventScroll: true })
  $('#quick').onclick = () => online({ type: 'quick' })
  function create(local) {
    const msg = {
      type: 'create',
      equal: $('#equal').checked,
      traffic: $('#traf').checked,
      ghost: $('#ghost').checked,
      limit: +$('#limit').value,
    }
    if (local) host(msg)
    else online(msg)
  }
  $('#create').onclick = () => create(false)
  if (android)
    $('#lan').onclick = () => {
      loading = false
      create(true)
    }
  const video = $('#video')
  const decode = scanner()
  let scanned = ''
  function parse(raw) {
    const link = invitation(raw)
    if (!link) {
      notice('QR bukan undangan Apex Rush. Coba kode 6 karakter.')
      return false
    }
    // Never open an arbitrary QR as a page or connect until the player presses Join.
    scanned = link.server
    $('#code').value = link.room
    $('#inviteInfo').textContent =
      scanned && scanned !== directory.server && scanned !== selected
        ? 'Server undangan • ' + scanned
        : 'Undangan terbaca • ' + link.room
    notice('Undangan terbaca. Tekan Gabung.')
    return true
  }
  $('#code').oninput = () => {
    scanned = ''
    $('#inviteInfo').textContent = ''
  }
  $('#join').onclick = () => {
    const raw = $('#code').value.trim()
    if (raw.includes('://') && !parse(raw)) return
    const code = $('#code').value.trim().toUpperCase()
    if (!/^[A-Z2-9]{6}$/.test(code)) return notice('Masukkan kode 6 karakter.')
    if (scanned) {
      if (!android && location.protocol === 'https:' && scanned.startsWith('http:'))
        return notice('Untuk server HTTP lokal, gunakan APK atau buka web dari host LAN.')
      selectServer(scanned)
    }
    online({ type: 'join', code })
  }
  function stopScanner() {
    scan?.getTracks().forEach((t) => t.stop())
    scan = null
    video.srcObject = null
    video.hidden = true
    if (video.isConnected) $('#scan').innerHTML = icon('cam') + ' Pindai QR'
  }
  $('#gallery').onclick = () => $('#photo').click()
  $('#photo').onchange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    stopScanner()
    const img = new Image()
    img.src = URL.createObjectURL(file)
    try {
      await img.decode()
      const raw = await decode(img)
      if (video.isConnected) raw ? parse(raw) : notice('QR belum terbaca. Pangkas gambar di sekitar kode.')
    } catch {
      notice('Gambar gagal dibaca. Pilih foto atau tangkapan layar QR.')
    } finally {
      URL.revokeObjectURL(img.src)
    }
  }
  $('#scan').onclick = async () => {
    if (scan) return stopScanner()
    if (android?.camera) {
      window.qrResult = (raw) => {
        if (!video.isConnected) return
        raw ? parse(raw) : notice('Kamera tidak tersedia. Izinkan kamera atau pilih gambar QR.')
      }
      return android.camera()
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      notice('Kamera langsung memerlukan HTTPS. Pilih gambar QR.')
      return $('#photo').click()
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      if (!video.isConnected || scan) return stream.getTracks().forEach((t) => t.stop())
      scan = stream
      video.srcObject = stream
      video.hidden = false
      $('#scan').textContent = 'Tutup kamera'
      await video.play()
      video.scrollIntoView({ block: 'nearest' })
      async function read() {
        if (scan !== stream || !video.isConnected) return
        const raw = await decode(video, true).catch(() => null)
        if (scan !== stream || !video.isConnected) return
        if (raw && parse(raw)) stopScanner()
        else setTimeout(read, 180)
      }
      read()
    } catch {
      stopScanner()
      notice('Kamera tidak tersedia. Izinkan kamera atau pilih gambar QR.')
    }
  }
}
function host(msg) {
  const hub = createHub(),
    clients = new Map()
  window.lanEvent = (id, data) => {
    if (id === -1) {
      notice('Hotspot gagal dibuka. Periksa jaringan.')
      multi()
      return
    }
    if (data === null) {
      clients.get(id)?.close()
      clients.delete(id)
      return
    }
    if (!clients.has(id))
      clients.set(
        id,
        hub.connect((m) => android.send(id, JSON.stringify(m))),
      )
    try {
      clients.get(id).handle(JSON.parse(data))
    } catch {}
  }
  localHost = true
  const ip = android.start()
  if (!ip) {
    leave()
    return notice('Aktifkan Wi-Fi atau hotspot lebih dulu.')
  }
  let last = performance.now()
  hostTimer = setInterval(() => {
    const now = performance.now()
    last = Math.max(last, now - 200)
    while (now - last >= 20) {
      hub.step()
      last += 20
    }
  }, 10)
  setTimeout(() => {
    if (localHost) connect(msg, 'http://' + ip + ':8787', true)
  }, 450)
}
function connect(msg, base, lan = false, started = Date.now()) {
  if (!base) return notice('Masukkan alamat server terlebih dahulu.')
  let ws
  try {
    serverURL = address(base.trim())
    inviteServer = ''
    ws = new WebSocket((lan ? 'ws://127.0.0.1:8787' : serverURL.replace(/^http/, 'ws')) + '/race')
  } catch {
    return notice('Periksa alamat server dan protokol HTTP atau HTTPS.')
  }
  if (scan) scan.getTracks().forEach((t) => t.stop())
  scan = null
  socket = ws
  ping = 0
  const renderHost = serverURL.endsWith('.onrender.com')
  let opened = false
  const wait = renderHost
    ? 'Server gratis mungkin sedang tidur. Koneksi akan dicoba ulang otomatis hingga 90 detik.'
    : 'Menunggu server balap.'
  shell('Menghubungkan…', '<p>' + wait + '</p>', () => multi())
  const timer = setTimeout(
    () => {
      if (ws === socket && !opened) ws.close()
    },
    renderHost ? Math.max(1, 90000 - (Date.now() - started)) : 18000,
  )
  ws.onopen = () => {
    opened = true
    clearTimeout(timer)
    send(msg.type, { ...msg, name: player, car })
    heartbeat = setInterval(() => send('ping', { at: Date.now() }), 1800)
  }
  ws.onclose = () => {
    clearTimeout(timer)
    if (ws !== socket) return
    if (!opened && renderHost && Date.now() - started < 86000) {
      retry = setTimeout(() => {
        if (ws === socket) connect(msg, base, lan, started)
      }, 3000)
      return
    }
    multi()
    notice(opened ? 'Koneksi terputus. Silakan gabung ulang.' : 'Server belum merespons. Coba lagi nanti.')
  }
  ws.onmessage = (e) => {
    let m
    try {
      m = JSON.parse(e.data)
      if (!m || typeof m !== 'object') throw Error()
      if (m.type === 'room') {
        if (
          typeof m.code !== 'string' ||
          !/^[A-Z2-9]{6}$/.test(m.code) ||
          !Number.isInteger(m.opt.limit) ||
          !m.players.every(validPilot) ||
          !m.players.some((p) => p.name === player)
        )
          throw Error()
      }
      if (
        m.type === 'sync' &&
        (!Array.isArray(m.rows) ||
          m.rows.length > 10 ||
          !m.rows.every(
            (row) => Array.isArray(row) && row.length === 8 && row.slice(0, 7).every(Number.isFinite),
          ))
      )
        throw Error()
      if (m.type === 'start' || m.type === 'result') {
        const { opt, list } = m.game
        if (
          !Number.isInteger(opt.track) ||
          !tracks[opt.track] ||
          list.length > 64 ||
          !list.every(
            (p) =>
              (p.traffic || validPilot(p)) &&
              Number.isInteger(p.id) &&
              !!cars[p.id] &&
              [p.s, p.v, p.x].every(Number.isFinite),
          ) ||
          !list.some((p) => !p.traffic && p.name === player)
        )
          throw Error()
      }
    } catch {
      ws.close()
      return
    }
    function validPilot(p) {
      return (
        validName(p.name) &&
        Number.isInteger(p.id) &&
        !!cars[p.id] &&
        typeof p.paint === 'string' &&
        /^#[0-9a-f]{6}$/i.test(p.paint)
      )
    }
    if (m.type === 'error') {
      multi()
      notice(m.error)
    }
    if (m.type === 'pong') ping = Date.now() - m.at
    if (m.type === 'room') {
      if (!lan && cloudOrigin(serverURL)) localStorage.onlineServer = serverURL
      lobby(m)
    }
    if (m.type === 'start') {
      if (!lan && cloudOrigin(serverURL)) localStorage.onlineServer = serverURL
      launch(m.game, true)
    }
    if (m.type === 'sync') live?.sync(m, ping)
    if (m.type === 'result') results(m.game, true)
    if (m.type === 'horn' && m.name !== player) horn()
  }
}
function lobby(m) {
  const me = m.players.find((p) => p.name === player),
    host = m.players[0] === me,
    back = () => multi()
  if (m.quick)
    return shell(
      'Mencari lawan…',
      '<p>Menunggu pembalap lain di antrean solo online. Lintasan akan dipilih secara acak.</p>',
      back,
    )
  const tag = 'Room • ' + m.code
  if (m.phase === 'vote') {
    shell(
      'Vote lintasan • ' + m.players.filter((p) => p.vote != null).length + '/' + m.players.length,
      '<div class="stack"><p>Suara terbanyak menang. Jika seri, lintasan teratas akan diundi.</p>' +
        tiles(
          me.vote,
          m.players.map((p) => p.vote),
        ) +
        '</div>',
      back,
      tag,
    )
    bindTiles((track) => send('ballot', { track }))
    return
  }
  if (m.phase === 'choose') {
    shell(
      'Pemilihan lintasan',
      host
        ? '<div class="btnrow">' +
            btn('vote', 'Voting') +
            btn('random', 'Acak', 'flag', 'secondary') +
            '</div>'
        : '<p>Menunggu pilihan host…</p>',
      back,
      tag,
    )
    if (host) {
      $('#vote').onclick = () => send('vote')
      $('#random').onclick = () => send('random')
    }
    return
  }
  const link = serverURL + '/?room=' + m.code
  shell(
    'Lobi balapan',
    '<div class="split"><div class="card stack"><h3>Pembalap ・ ' +
      m.players.length +
      '/10</h3><div>' +
      m.players
        .map(
          (p, i) =>
            '<div class="carrow"><i class="swatch" style="background:' +
            p.paint +
            '"></i><b>' +
            p.name +
            (i ? '' : ' • Host') +
            '<small>' +
            cars[p.id][0] +
            '</small></b><span class="' +
            (p.ready ? 'gold' : 'muted') +
            '">' +
            (p.ready ? 'Siap' : 'Menunggu') +
            '</span></div>',
        )
        .join('') +
      '</div><p>' +
      m.opt.limit +
      ' dtk • ' +
      (m.opt.traffic ? 'Lalu lintas' : 'Jalan kosong') +
      ' • ' +
      (m.opt.equal ? 'Setara' : 'Performa asli') +
      (m.opt.ghost ? ' • Tanpa kontak' : '') +
      '</p>' +
      (me.paint !== car.paint ? '<small>Warna otomatis disesuaikan agar unik.</small>' : '') +
      btn('ready', me.ready ? 'Batalkan siap' : 'Siap', 'flag', me.ready ? 'secondary' : 'primary') +
      (host ? btn('start', 'Mulai') : '') +
      '</div><div class="card stack"><h3>Undang teman</h3><h1 class="gold">' +
      m.code +
      '</h1><canvas class="qr" id="qr"></canvas><input id="link" type="text" hidden readonly>' +
      btn('copy', 'Salin undangan', null, 'secondary') +
      '</div></div>',
    back,
    tag,
  )
  if (localHost)
    $('#link').insertAdjacentHTML(
      'beforebegin',
      '<small>Teman perlu membuka APK di jaringan hotspot ini, lalu pindai QR atau tempel tautan di menu Gabung.</small>',
    )
  $('#link').value = link
  QRCode.toCanvas($('#qr'), link, { width: 512, margin: 5, errorCorrectionLevel: 'Q' })
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      $('#link').hidden = false
      $('#link').focus({ preventScroll: true })
      $('#link').select()
      if (!document.execCommand('copy')) return notice('Salin tautan yang dipilih.')
      $('#link').hidden = true
    }
    notice('Undangan disalin.')
  }
  $('#ready').onclick = () => send('ready')
  if (host) {
    $('#start').disabled = m.players.length < 2 || !m.players.every((p) => p.ready)
    $('#start').onclick = () => send('choose')
  }
}
function launch(game, online) {
  render('', 'racing')
  try {
    live = play(game, player, opts, online ? send : null, menu, () => results(game, false))
  } catch (e) {
    console.error(e)
    menu()
    notice('Balapan memerlukan dukungan WebGL 2.')
  }
}
function results(game, online) {
  leave()
  const order = ranks(game),
    first = order[0]
  if (first.finish) fanfare()
  shell(
    'Hasil balapan',
    '<div class="stack"><div class="split"><div id="garage"></div><div class="card stack">' +
      eyebrow(first.finish ? 'Winner • Juara 1' : 'Pemimpin saat waktu habis') +
      '<h2 class="gold">' +
      first.name +
      '</h2><h3>' +
      cars[first.id][0] +
      '</h3><p>' +
      Math.round(first.top * 3.6) +
      ' km/j ・ ' +
      (first.finish ? time(first.finish) : 'Belum finis') +
      '</p><div class="btnrow">' +
      btn('home', 'Ke lobi') +
      (!online ? btn('again', 'Ulangi', 'flag', 'secondary') : '') +
      '</div></div></div><table><thead><tr><th>#</th><th>Pembalap</th><th>Mobil</th><th>Puncak</th><th>Waktu</th></tr></thead><tbody>' +
      order
        .map(
          (p, i) =>
            '<tr><td>' +
            (i + 1) +
            '</td><td>' +
            p.name +
            '</td><td><button class="inspect" data-index="' +
            i +
            '"><i class="swatch" style="background:' +
            p.paint +
            '"></i>' +
            cars[p.id][0] +
            '</button></td><td>' +
            Math.round(p.top * 3.6) +
            ' km/j</td><td>' +
            (p.finish
              ? time(p.finish)
              : p.left
                ? 'Keluar'
                : Math.max(0, Math.floor((p.s / game.length) * 100)) + '%') +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div>',
    menu,
    tracks[game.opt.track][0],
  )
  $('.shell').classList.add('results')
  const ribbons = Array.from(
    { length: 56 },
    (_, i) =>
      '<i style="left:' +
      ((i * 37) % 100) +
      '%;animation-delay:' +
      (i % 13) * 0.13 +
      's;animation-duration:' +
      (1.4 + (i % 7) * 0.25) +
      's"></i>',
  ).join('')
  if (first.finish) $('#garage').classList.add('winner')
  $('#garage').insertAdjacentHTML(
    'beforeend',
    '<div class="confetti">' +
      ribbons +
      '</div><div class="medal">01</div><img class="driver" src="' +
      asset('art/driver.webp') +
      '" alt="Pembalap pemenang">',
  )
  $('.driver').hidden = !first.finish
  displayCar(first)
  if (first.finish) {
    const garage = $('#garage')
    const scene = document.createElement('button')
    scene.className = 'champion'
    scene.innerHTML =
      '<span class="championLabel">JUARA 01  /  ' +
      tracks[game.opt.track][0] +
      '</span><strong>' +
      first.name +
      '</strong><span>' +
      cars[first.id][0] +
      '　•　' +
      time(first.finish) +
      '</span><small>Lihat klasemen  ›</small>'
    garage.classList.add('premiere')
    garage.append(scene)
    const reveal = () => {
      if (!garage.isConnected || !scene.isConnected) return
      scene.remove()
      garage.classList.remove('premiere')
      window.dispatchEvent(new Event('resize'))
      document.querySelectorAll('tbody tr').forEach((el, i) =>
        el.animate?.(
          [
            { opacity: 0, transform: 'translateX(-44px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 400, delay: i * 85, fill: 'backwards' },
        ),
      )
    }
    window.dispatchEvent(new Event('resize'))
    scene.onclick = reveal
    // Start the showcase clock after the initial frame has made it to the display.
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(reveal, 4300)))
  }
  $('#home').onclick = menu
  document.querySelectorAll('.inspect').forEach(
    (el) =>
      (el.onclick = () => {
        const p = order[+el.dataset.index]
        $('.driver').hidden = p !== first || !first.finish
        $('#garage').classList.toggle('winner', p === first && !!first.finish)
        displayCar(p)
        document
          .querySelectorAll('.inspect')
          .forEach((b) => b.closest('tr').classList.toggle('viewing', b === el))
        notice(p.name + ' • ' + cars[p.id][0])
      }),
  )
  if (!online) $('#again').onclick = () => launch(single(game.opt, { ...car, name: player }), false)
}
async function boot() {
  if (android) {
    const splash = $('#splash')
    splash.hidden = false
    window.apexInvitation = acceptInvitation
    acceptInvitation()
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const hero = new Image()
    hero.src = asset('art/apex.webp')
    await Promise.all([
      delay(2800),
      Promise.race([
        Promise.allSettled([document.fonts?.ready, hero.decode(), prepareVehicles()]),
        delay(6000),
      ]),
    ])
    splash.classList.add('ready')
    await delay(380)
    splash.hidden = true
  } else if (!standalone && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js').catch(console.warn)
  if (player && validName(player) && get(account(player), null)) enter()
  else {
    player = null
    auth()
  }
}
boot()
