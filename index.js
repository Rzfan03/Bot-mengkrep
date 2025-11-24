// bot.js
const mineflayer = require('mineflayer')

const config = {
  host: 'RzfanServer.aternos.me', // ganti dengan IP / domain server Aternos saat servernya hidup
  port: 51743,                    // ganti jika port berbeda
  username: 'BOT',        // nama pemain (untuk server offline/cracked)
  // Untuk server online (Microsoft auth) butuh token/flow auth, contoh di dokumentasi mineflayer.
  // auth: 'mojang' | 'microsoft'  // sesuaikan bila perlu
}

let bot = null
let reconnectDelay = 5000 // 5 detik awal

function createBot() {
  console.log('Mencoba connect ke server:', config.host)
  bot = mineflayer.createBot(config)

  bot.on('login', () => {
    console.log('Bot connected —', new Date().toLocaleString())
    reconnectDelay = 5000 // reset delay kalau berhasil
    // contoh: sapa chat
    safeChat('Halo! Bot otomatis online.')
  })

  bot.on('end', (reason) => {
    console.log('Disconnected:', reason || 'no reason')
    scheduleReconnect()
  })

  bot.on('error', (err) => {
    console.error('Bot error:', err && err.message || err)
    // jangan crash, schedule reconnect
    if (!bot || bot.endsWith === undefined) scheduleReconnect()
  })

  // contoh event: tanggapi chat
  bot.on('chat', (username, message) => {
    if (username === bot.username) return
    console.log(`<${username}> ${message}`)
    // contoh sederhana: balas "hi"
    if (message.toLowerCase().includes('hi')) {
      safeChat(`Hi ${username}!`)
    }
  })
}

// fungsi chat yang aman (cek bot ready)
function safeChat(msg) {
  if (!bot || !bot.entity) return
  try {
    bot.chat(msg)
  } catch (e) {
    console.warn('Gagal kirim chat:', e && e.message)
  }
}

let keepAliveInterval = null
function startKeepAlive() {
  // kirim chat ringan tiap 4 menit untuk menjaga sebagai "player online"
  // catatan: jangan spam. Sesuaikan interval agar sopan.
  if (keepAliveInterval) clearInterval(keepAliveInterval)
  keepAliveInterval = setInterval(() => {
    if (bot && bot.entity) {
      safeChat('/list') // contoh: perintah ringan; atau "ping"
    }
  }, 4 * 60 * 1000) // 4 menit
}

function scheduleReconnect() {
  if (bot) {
    try { bot.quit && bot.quit() } catch {}
    bot = null
  }
  console.log(`Mencoba reconnect dalam ${reconnectDelay/1000}s...`)
  setTimeout(() => {
    // tingkatkan backoff
    reconnectDelay = Math.min(reconnectDelay * 1.5, 5 * 60 * 1000) // max 5 menit
    createBot()
  }, reconnectDelay)
}

// start
createBot()
startKeepAlive()

// graceful shutdown
process.on('SIGINT', () => {
  console.log('Stopping bot...')
  try { if (bot) bot.quit() } catch {}
  process.exit()
})
