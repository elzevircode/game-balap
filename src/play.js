import { road, clamp, ranks, tick, drive, tracks } from './game.js'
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
    input = { gas: 0, steer: 0, brake: 0, drift: 0 }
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
    '<div class="count"></div><div id="driftHud"></div><div id="mini"><canvas width="210" height="280"></canvas></div><div class="gauge"><div class="revs"><i></i></div><div class="speedRow"><div class="speed"></div><strong id="gear"></strong></div><div class="units"><b>KM/J</b><span id="rpm"></span></div></div><div class="help">W A S D &nbsp; Mengemudi　 Spasi &nbsp; Drift　 C &nbsp; Kamera　 B &nbsp; Belakang　 H &nbsp; Klakson　 Esc &nbsp; Menu</div>' +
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
    ':var(--inset)"><button data-key="drift">DRIFT</button><button data-key="brake">REM</button><button data-key="gas">GAS</button></div><div class="overlay" hidden><div class="stack"><h2>' +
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
    net = $('#net'),
    menuOverlay = $('.overlay'),
    driftHud = $('#driftHud'),
    gear = $('#gear'),
    rpm = $('#rpm'),
    revs = $('.revs i'),
    map = $('#mini canvas').getContext('2d')
  let radarAt = 0
  function radar(now) {
    if (now - radarAt < 64) return
    radarAt = now
    const i = game.opt.track,
      offset = road(i, me.s)
    const x = (s) => 105 + clamp((road(i, s) - offset) * 0.82, -95, 95)
    map.clearRect(0, 0, 210, 280)
    map.beginPath()
    for (let d = -55; d <= 225; d += 4) map.lineTo(x(me.s + d), 225 - d)
    for (const [width, color] of [
      [17, '#03071599'],
      [10, '#fff9'],
    ]) {
      map.lineWidth = width
      map.strokeStyle = color
      map.stroke()
    }
    for (const p of [...racers].reverse()) {
      if (p.left) continue
      map.beginPath()
      map.arc(x(p.s) + p.x, 225 - (p.s - me.s), p === me ? 10 : 6, 0, Math.PI * 2)
      map.lineWidth = 3
      map.strokeStyle = '#08121b'
      map.stroke()
      map.fillStyle = p === me ? '#ffbe0a' : p.paint
      map.fill()
    }
  }
  const stage = $('#stage')
  let drag = null,
    orbit = 0,
    offset = 0
  listen(stage, 'pointerdown', (e) => {
    if (drag || !menuOverlay.hidden) return
    stage.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX }
  })
  listen(stage, 'pointermove', (e) => {
    if (e.pointerId === drag?.id)
      offset = clamp(((drag.x - e.clientX) / stage.clientWidth) * 7.4, -Math.PI, Math.PI)
  })
  const release = (e) => {
    if (e.pointerId === drag?.id) {
      drag = null
      offset = 0
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(stage, type, release)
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
    previous = ''
    keys.clear()
    held.clear()
    drag = null
    offset = orbit = 0
    analogValue = 0
    hud.querySelectorAll('.down').forEach((el) => el.classList.remove('down'))
    if (analog) $('#stick span').style.transform = ''
  }
  function pause() {
    const overlay = $('.overlay')
    overlay.hidden = !overlay.hidden
    paused = !send && !overlay.hidden
    clear()
    if (!send) raceAudio(!paused, me.id)
  }
  $('#cam').onclick = change
  $('#horn').onclick = honk
  $('#pause').onclick = pause
  $('#resume').onclick = pause
  $('#quit').onclick = exit
  listen(window, 'keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (e.code === 'Escape') pause()
    if (e.code === 'KeyC') change()
    if (e.code === 'KeyH') honk()
    keys.add(e.code)
    transmit()
  })
  listen(window, 'keyup', (e) => {
    keys.delete(e.code)
    transmit()
  })
  listen(window, 'blur', () => {
    clear()
    if (!paused && !send) pause()
  })
  for (const el of hud.querySelectorAll('[data-key]')) {
    el.onpointerdown = (e) => {
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      held.set(e.pointerId, el.dataset.key)
      transmit()
      el.classList.add('down')
    }
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        (e) => {
          held.delete(e.pointerId)
          transmit()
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
    if (!menuOverlay.hidden) {
      input.gas = input.steer = input.drift = input.brake = 0
      return
    }
    input.gas = down('gas', 'KeyW', 'ArrowUp')
    input.brake = down('brake', 'KeyS', 'ArrowDown')
    input.drift = down('drift', 'Space', 'ShiftLeft', 'ShiftRight')
    input.steer = analogValue || down('right', 'KeyD', 'ArrowRight') - down('left', 'KeyA', 'ArrowLeft')
  }
  // First changed sample is sent from the input event instead of waiting for
  // the next draw. The loop sends coalesced changes and periodic keepalives.
  function transmit(now = performance.now()) {
    if (!send) return
    read()
    const next = JSON.stringify(input)
    if ((next !== previous && now - updateAt >= 14) || now - updateAt > 350) {
      send('input', input)
      previous = next
      updateAt = now
    }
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
      if (p !== me && Number.isFinite(m.spins?.[i])) p.spin = clamp(m.spins[i], -6.29, 6.29)
      if (p !== me && Number.isFinite(m.slides?.[i])) p.slip = clamp(m.slides[i], -0.65, 0.65)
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
      if (!send) read()
      const look = keys.has('KeyB') ? Math.PI : offset
      orbit += (look - orbit) * (1 - Math.exp(-elapsed * 17))
      if (!look && Math.abs(orbit) < 0.01) orbit = 0
      if (send) {
        transmit(now)
        if (now - serverAt < 1200) online(elapsed)
      } else {
        acc += elapsed
        while (acc >= 0.01) {
          tick(game, { [name]: input }, 0.01)
          acc -= 0.01
        }
        if (game.end) return finish()
      }
      const frameTime = 1000 / settings.fps
      if (now - rendered >= frameTime - 0.6) {
        rendered = !rendered || now - rendered > 2 * frameTime ? now : rendered + frameTime
        let near = null
        for (const other of game.list) {
          if (other === me || other.left || other.finish || Math.abs(other.s - me.s) >= 45) continue
          const x = other.x - me.x,
            z = other.s - me.s,
            distance = Math.hypot(x, z)
          if (distance < 45 && (!near || distance < near.distance))
            near = { x, distance, v: other.v, dv: Math.sign(z) * (other.v - me.v) }
        }
        const audio = rev(me.v, me.finish ? 0 : input.gas, {
          equal: game.opt.equal,
          slip: me.slip,
          staged: game.t < 0,
          cockpit: pov === 2,
          near,
          walls: tracks[game.opt.track][5] === 'city' || (me.s % 530 > 90 && me.s % 530 < 190),
        })
        gear.textContent = game.t < 0 ? 'N' : audio.gear
        rpm.textContent = audio.rpm + ' RPM'
        revs.style.transform = 'scaleX(' + audio.load + ')'
        graphics.draw(pov, now, input.brake, audio, orbit)
        const n = game.t < 0 ? Math.ceil(-game.t) : game.t < 0.9 ? 'GAS!' : me.finish ? 'FINIS' : ''
        if (n !== oldCount) {
          oldCount = n
          count.textContent = n
          if (n)
            count.animate?.(
              [
                { opacity: 0, transform: 'scale(1.8)' },
                { opacity: 1, transform: 'scale(1)', offset: 0.22 },
                { opacity: 0.95, transform: 'scale(.9)' },
              ],
              { duration: 850 },
            )
          if (n) tone(n === 'GAS!' ? 960 : 440, 0.38, 'square', 0.12)
        }
        if (send) net.textContent = now - serverAt > 1200 ? 'Koneksi…' : ping ? ping + ' ms' : 'Online'
        if (me.hit > 0 && wasHit <= 0) sample('impact')
        wasHit = me.hit
        if ((input.brake || Math.abs(me.slip) > 0.12) && me.v > 18 && now - skidTime > 700) {
          sample('skid', 0.24)
          skidTime = now
        }
        radar(now)
        driftHud.textContent = me.spin
          ? '360°  •  SPIN'
          : Math.abs(me.slip) > 0.12
            ? 'DRIFT  ' + Math.floor(me.driftMeters) + ' M'
            : ''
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
  raceAudio(true, me.id)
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
