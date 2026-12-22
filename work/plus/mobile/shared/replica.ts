import { changes, merge, project, ledgerSchema, type Ledger } from './ledger'
import { schema, type Data } from './model'
import { exchange, type Home, type Random } from './wire'
import { withLibrary } from './library'

export class Replica {
  rows: Ledger
  data: Data
  actor: string
  random: Random
  private revision = 0
  private running = false
  constructor(data: Data, saved: unknown, actor: string, random: Random) {
    this.actor = actor
    this.random = random
    const base = ledgerSchema.parse(saved ?? {})
    const previous = Object.keys(base).length ? project(base) : undefined
    this.data = withLibrary(schema.parse(data))
    this.rows = changes(previous, this.data, base, actor)
  }
  edit(next: Data) {
    const data = withLibrary(schema.parse(next))
    this.rows = changes(this.data, data, this.rows, this.actor)
    this.data = data
    this.revision++
  }
  async sync(home: Home, beforeMerge?: () => void) {
    if (this.running) throw Error('Sync is already running.')
    this.running = true
    try {
      const revision = this.revision
      const received = await exchange(home, this.rows, this.random)
      beforeMerge?.()
      const rows = merge(this.rows, received)
      const data = project(rows)
      this.data = data
      this.rows = rows
      return revision !== this.revision
    } finally {
      this.running = false
    }
  }
}
