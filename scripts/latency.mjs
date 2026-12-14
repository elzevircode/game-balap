// A real ten-client smoke test. Start a local server on port 3000 first.
import assert from 'node:assert/strict'
let sockets = [],
  times = [],
  started = 0,
  frames = 0
let code,
  players = []
const deadline = setTimeout(() => {
  console.error('timeout')
  process.exit(1)
}, 18000)
function join(i) {
  const socket = new WebSocket('ws://127.0.0.1:' + (process.env.PORT || 3000) + '/race')
  sockets.push(socket)
  function send(type, data) {
    socket.send(JSON.stringify({ type, ...data }))
  }
  socket.onopen = () => send(i ? 'join' : 'create', { name: 'pilot' + i, code })
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.type === 'error') throw Error(m.error)
    if (m.type === 'room') {
      if (!code) {
        code = m.code
        for (let j = 1; j < 10; j++) join(j)
      }
      if (!m.players.find((p) => p.name === 'pilot' + i).ready && !players[i]) {
        players[i] = 1
        send('ready')
      }
      if (i === 0 && m.players.length === 10 && m.players.every((p) => p.ready)) {
        if (m.phase === 'lobby') send('choose')
        if (m.phase === 'choose') send('random')
      }
    }
    if (m.type === 'start') {
      started++
      assert.equal(m.game.list.length, 10)
      send('input', { gas: 1, drift: 1, steer: 0.3 })
      const id = setInterval(() => {
        if (socket.readyState === 1) {
          send('ping', { at: performance.now() })
          send('input', { gas: 1, drift: 1, steer: 0.3 })
        } else clearInterval(id)
      }, 100)
    }
    if (m.type === 'pong') times.push(performance.now() - m.at)
    if (m.type === 'sync') {
      frames++
      if (m.t > 1.5 && i === 0) {
        assert.equal(started, 10)
        assert.equal(m.slides.length, 10)
        assert.ok(m.slides[0] > 0)
        assert.ok(m.rows[0][0] > 0)
        times.sort((a, b) => a - b)
        console.log(
          'peers',
          started,
          'snapshots',
          frames,
          'RTT samples',
          times.length,
          'median',
          times[Math.floor(times.length / 2)],
          'p95',
          times[Math.floor(times.length * 0.95)],
        )
        clearTimeout(deadline)
        for (const s of sockets) s.close()
        process.exit(0)
      }
    }
  }
}
join(0)
