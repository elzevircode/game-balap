import { clamp, ranks, tick, drive, tracks } from './game.js'
import { world } from './graphics.js'
import { raceAudio, rev, tone, horn, sample } from './audio.js'
import { $, btn, icon, round, time, notice } from './ui.js'

export function play(game, name, settings, send, exit, finish) {
  const me = game.list.find((p) => p.name === name),
    hud = $('#hud')
  const graphics = world($('#stage'), game, me, settings)
  const touch = settings.control === 'auto' ? navigator.maxTouchPoints > 0 : settings.control !== 'keys'
  const analog = settings.control === 'analog',
    keys = new Set(),
    held = new Map(),
    events = new AbortController()
  const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: events.signal })
  let pov = settings.pov,
    paused = false,
    frame,
    oldCount,
    wasHit = 0,
    analogValue = 0,
    skidTime = 0,
    previous = '',
    input = { gas: 0, steer: 0, brake: 0 }
  let last = performance.now(),
    rendered = 0,
    acc = 0,
    ping = 0,
    serverAt = last,
    updateAt = last
  const racers = game.list.filter((v) => !v.traffic),
    targets = new Map()
  hud.className = touch ? 'touchOn' : ''
  hud.style.setProperty('--size', Math.min(innerWidth * 0.16, settings.size) + 'px')
  hud.style.setProperty('--bottom', settings.bottom + '%')
  hud.style.setProperty('--inset', settings.inset + '%')
  hud.innerHTML =
    '<div class="raceTop"><div><div class="kicker">Posisi</div><div class="display"><em id="pos"></em> / ' +
    racers.length +
    '</div><div id="net" class="kicker"></div></div><div class="raceTime"><div class="kicker">' +
    tracks[game.opt.track][0] +
    ' • <span id="pct"></span></div><div class="progress"><i id="bar"></i></div><div class="display" id="time"></div></div><div class="row">' +
    round('sound', 'Klakson', 'horn') +
    round('cam', 'Ubah kamera') +
    round(send ? 'close' : 'pause', 'Menu balap', 'pause') +
    '</div></div>' +
    '<div class="count"></div><div class="gauge"><div class="speed"></div><div class="kicker gold">km/j</div></div><div class="help">W A S D &nbsp; Mengemudi　 C &nbsp; Kamera　 H &nbsp; Klakson　 Esc &nbsp; Menu</div>' +
    '<div class="touch" style="' +
    (settings.mirror ? 'right' : 'left') +
    ':var(--inset)">' +
    (analog
      ? '<div id="stick"><span></span></div>'
      : '<button data-key="left" aria-label="Kiri">' +
        icon('left') +
        '</button><button data-key="right" aria-label="Kanan">' +
        icon('right') +
        '</button>') +
    '</div><div class="touch" style="' +
    (settings.mirror ? 'left' : 'right') +
    ':var(--inset)"><button data-key="brake">REM</button><button data-key="gas">GAS</button></div><div class="overlay" hidden><div class="stack"><h2>' +
    (send ? 'Balapan tetap berjalan' : 'Jeda') +
    '</h2>' +
    btn('resume', 'Lanjutkan') +
    btn('quit', 'Keluar balapan', 'logout', 'secondary') +
    '</div></div>'
  const gas = $('.speed'),
    timer = $('#time'),
    pos = $('#pos'),
    bar = $('#bar'),
    pct = $('#pct'),
    count = $('.count'),
    net = $('#net')
  function change() {
    pov = (pov + 1) % 5
    notice(['Kejar', 'Jauh', 'Kokpit', 'Kap mesin', 'Lihat belakang'][pov])
  }
  function honk() {
    horn()
    send?.('horn')
  }
  function clear() {
    send?.('input', { gas: 0, brake: 0, steer: 0 })
    keys.clear()
    held.clear()
    analogValue = 0
    hud.querySelectorAll('.down').forEach((el) => el.classList.remove('down'))
    if (analog) $('#stick span').style.transform = ''
  }
  function pause() {
    const overlay = $('.overlay')
    overlay.hidden = !overlay.hidden
    paused = !send && !overlay.hidden
    clear()
    if (!send) raceAudio(!paused)
  }
  $('#cam').onclick = change
  $('#horn').onclick = honk
  $('#pause').onclick = pause
  $('#resume').onclick = pause
  $('#quit').onclick = exit
  listen(window, 'keydown', (e) => {
    if (e.repeat) return
    if (e.code === 'Escape') pause()
    if (e.code === 'KeyC') change()
    if (e.code === 'KeyH') honk()
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
  })
  listen(window, 'keyup', (e) => keys.delete(e.code))
  listen(window, 'blur', () => {
    clear()
    if (!paused && !send) pause()
  })
  for (const el of hud.querySelectorAll('[data-key]')) {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      held.set(e.pointerId, el.dataset.key)
      el.classList.add('down')
    }
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        (e) => {
          held.delete(e.pointerId)
          el.classList.remove('down')
        }
  }
  if (analog) {
    const stick = $('#stick')
    const move = (e) => {
      let b = stick.getBoundingClientRect()
      analogValue = clamp((e.clientX - b.left - b.width / 2) / (b.width * 0.35), -1, 1)
      stick.firstChild.style.transform = 'translateX(' + analogValue * 68 + '%)'
    }
    stick.onpointerdown = (e) => {
      stick.setPointerCapture(e.pointerId)
      move(e)
    }
    stick.onpointermove = (e) => {
      if (stick.hasPointerCapture(e.pointerId)) move(e)
    }
    stick.onlostpointercapture =
      stick.onpointercancel =
      stick.onpointerup =
        () => {
          analogValue = 0
          stick.firstChild.style.transform = ''
        }
  }
  function read() {
    const down = (control, ...keyboard) =>
      +[...held.values()].includes(control) || +keyboard.some((k) => keys.has(k))
    input.gas = down('gas', 'KeyW', 'ArrowUp')
    input.brake = down('brake', 'KeyS', 'ArrowDown', 'Space')
    input.steer = analogValue || down('right', 'KeyD', 'ArrowRight') - down('left', 'KeyA', 'ArrowLeft')
  }
  function sync(m, ms) {
    if (m.rows.length !== racers.length) return
    ping = ms
    serverAt = performance.now()
    game.t = m.t + Math.min(0.13, ping / 2000)
    game.cutoff = m.cutoff
    m.rows.forEach(([s, x, v, vx, top, hit, finish, left], i) => {
      const p = racers[i]
      Object.assign(p, { top, hit, finish, left })
      targets.set(p, { s: s + v * Math.min(0.13, ping / 2000), x, v, vx })
    })
  }
  function online(dt) {
    game.t += dt
    if (game.t < 0) return
    for (const p of game.list) {
      if (p.traffic) {
        p.s += p.v * (game.t - (p.clock || 0))
        p.clock = game.t
        continue
      }
      const target = targets.get(p)
      if (!target) continue
      target.s += target.v * dt
      target.x += target.vx * dt
      if (p === me && !p.finish) drive(p, input, game.opt, dt)
      else {
        p.s += p.v * dt
        p.x += p.vx * dt
      }
      const a = Math.abs(target.s - p.s) > 6 ? 1 : Math.min(1, dt * 18)
      for (const k of ['s', 'x', 'v', 'vx']) p[k] += (target[k] - p[k]) * a
    }
  }
  function loop(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000)
    last = now
    if (!paused) {
      read()
      if (send) {
        const next = JSON.stringify(input)
        if ((previous !== next && now - updateAt > 14) || now - updateAt > 350) {
          send('input', input)
          previous = next
          updateAt = now
        }
        if (now - serverAt < 1200) online(elapsed)
      } else {
        acc += elapsed
        while (acc >= 0.01) {
          tick(game, { [name]: input }, 0.01)
          acc -= 0.01
        }
        if (game.end) return finish()
      }
      if (now - rendered >= 1000 / settings.fps - 1) {
        rendered = now
        graphics.draw(pov, now, input.brake)
        const n = game.t < 0 ? Math.ceil(-game.t) : game.t < 0.9 ? 'GAS!' : me.finish ? 'FINIS' : ''
        if (n !== oldCount) {
          oldCount = n
          count.textContent = n
          if (n) tone(n === 'GAS!' ? 960 : 440, 0.38, 'square', 0.12)
        }
        if (send) net.textContent = now - serverAt > 1200 ? 'Koneksi…' : ping ? ping + ' ms' : 'Online'
        if (me.hit > 0 && wasHit <= 0) sample('impact')
        wasHit = me.hit
        if (input.brake && me.v > 18 && now - skidTime > 700) {
          sample('skid', 0.24)
          skidTime = now
        }
        rev(me.v, input.gas)
        const ratio = clamp((me.s / game.length) * 100, 0, 100)
        bar.style.width = ratio + '%'
        pct.textContent = Math.floor(ratio) + '%'
        gas.textContent = Math.round(me.v * 3.6)
        pos.textContent = ranks(game).indexOf(me) + 1
        timer.textContent = time(
          Math.max(0, Math.min(game.opt.limit, game.cutoff ?? Infinity) - Math.max(0, game.t)),
        )
      }
    }
    frame = requestAnimationFrame(loop)
  }
  raceAudio(true)
  loop(performance.now())
  return {
    sync,
    close() {
      cancelAnimationFrame(frame)
      events.abort()
      graphics.close()
      hud.innerHTML = ''
      raceAudio(false)
    },
  }
}
