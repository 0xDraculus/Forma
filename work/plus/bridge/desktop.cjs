// Local launcher for the unchanged Forma Home bridge. No public listener.
const { spawn } = require('node:child_process')
const { readFileSync, writeFileSync, statSync } = require('node:fs')
const { join } = require('node:path')
const { networkInterfaces } = require('node:os')
const { setTimeout: delay } = require('node:timers/promises')
const url = 'http://127.0.0.1:43821/'
const stop = join(__dirname, '.desktop-stop')
const action = process.argv[2]
const bridge = join(__dirname,'start.cjs')
const marker = () => statSync(stop, { throwIfNoEntry: false })?.mtimeMs
const html = readFileSync(join(__dirname, '../desktop/index.html'))
const privateIPs = () => new Set(Object.values(networkInterfaces()).flat().filter(a =>
  a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(a.address)
).map(a => a.address))

async function ready() {
  let response
  try {
    response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(1500) })
  } catch (e) {
    if (e.cause?.code === 'ECONNREFUSED') return false
    throw Error('Cannot verify the local web server on port 43821.')
  }
  if (response.status !== 200 || !html.equals(Buffer.from(await response.arrayBuffer()))) {
    throw Error('Another program is using port 43821. No program was stopped.')
  }
  return true
}

async function start() {
  if (!await ready()) {
    const child = spawn(process.execPath, [__filename, '--desktop'], {
      cwd: __dirname, windowsHide: true, detached: true, stdio: 'ignore'
    })
    child.unref()
    let ok = false
    for (let i = 0; i < 65; i++) {
      await delay(160)
      if (await ready()) { ok = true; break }
      if (child.exitCode !== null) break
    }
    if (!ok) throw Error('Forma could not start. Run node bridge/start.cjs 127.0.0.1 from the Forma-Home folder for details.')
  }
  console.log('Forma is ready at ' + url)
  if (action !== '--check') {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler',url], { windowsHide: true, stdio:'ignore' })
    browser.on('error', () => console.log('Open ' + url + ' in your browser.'))
    browser.unref()
  }
}

if (action === '--desktop') {
  const initial = marker()
  process.argv = [process.execPath, bridge, '127.0.0.1', '43821']
  require(bridge)
  // The only process that honors this signal is the local-only bridge started here.
  setInterval(() => { if (marker() !== initial) process.exit(0) }, 700).unref()
} else if (action === '--stop') {
  writeFileSync(stop, String(Date.now()), { mode: 0o600 })
  console.log('Stop requested for local desktop mode.')
} else if (action === '--auto' && privateIPs().size < 2) {
  process.argv = [process.execPath, bridge]
  require(bridge)
} else {
  if (action === '--auto') {
    console.log('Multiple network adapters found. Opening desktop mode.')
    console.log('To pair devices, stop desktop mode with Stop Forma.cmd. Then run node bridge/start.cjs followed by your home IP:')
    console.log([...privateIPs()].join('\n'))
  }
  start().catch(e => { console.error(e.message); process.exitCode = 1 })
}
