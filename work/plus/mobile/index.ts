import { registerRootComponent } from 'expo'
import * as Crypto from 'expo-crypto'
import App from './App'
if (!globalThis.crypto?.randomUUID) {
  if (!globalThis.crypto)
    Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true })
  Object.defineProperty(globalThis.crypto, 'randomUUID', {
    value: Crypto.randomUUID,
    configurable: true,
  })
}
registerRootComponent(App)
