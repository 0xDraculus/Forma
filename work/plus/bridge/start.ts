import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { addresses, homeServer } from './server'
const available = addresses()
const preferred = process.argv[2]
const port = Number(process.argv[3] || 43821)
if (preferred && !available.includes(preferred) && preferred !== '127.0.0.1')
  throw Error(
    'Choose a home address on this computer. Available addresses: ' + available.join(', '),
  )
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error('Choose a port between 1024 and 65535.')
if (!preferred && available.length > 1) {
  console.log(
    'Choose your home Wi-Fi adapter. Run node bridge/start.cjs followed by one of these addresses.',
  )
  console.log(available.join('\n'))
  process.exit(0)
}
const hosts = preferred ? [preferred] : available
const code = randomBytes(16).toString('hex')
homeServer({
  directory: join(__dirname, 'data'),
  desktop: join(__dirname, '../desktop'),
  code,
  port,
  hosts,
})
  .then(() => {
    console.log(
      'Forma • Home bridge\nDesktop    http://127.0.0.1:' +
        port +
        '\nHome host  ' +
        (hosts[0] || 'Local only. Connect to home Wi-Fi and restart.') +
        '\nPort       ' +
        port +
        '\nPairing    ' +
        code.match(/.{4}/g)!.join('-') +
        '\nKeep this window open. Stop with Ctrl+C. Restart to change the code.',
    )
  })
  .catch((e) => {
    console.error('Cannot start the home bridge.', e.message)
    process.exitCode = 1
  })
