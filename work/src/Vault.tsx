import { useRef, useState, type ReactNode } from 'react'
import { Download, LockKeyhole, ShieldCheck, Upload } from 'lucide-react'
import { backup, restore, transfer, endpoint } from './repository'
import { seed } from './seed'
import { useApp } from './store'
import { Confirm, Dialog } from './ui'
import type { Data } from './model'

export function Vault() {
  const { data, persist, warning, replace, close, toast } = useApp()
  const [section, set] = useState('Storage')
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const [incoming, preview] = useState<Data>()
  const [enable, allow] = useState(false)
  const pass = useRef<HTMLInputElement>(null),
    url = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null)
  const phrase = () => pass.current?.value ?? ''
  const run = async (action: () => Promise<void>) => {
    wait(true)
    say('')
    preview(undefined)
    try {
      await action()
    } catch (e) {
      say(
        e instanceof TypeError
          ? 'Cannot reach this endpoint. Check the URL and server permissions.'
          : e instanceof Error
            ? e.message
            : 'Unable to read this backup.',
      )
    } finally {
      wait(false)
    }
  }
  const save = (value: Data, on: boolean) => {
    if (!replace(value, on)) {
      say('Browser storage is unavailable or full. Export a backup and check site permissions.')
      return
    }
    close()
    toast('Storage updated')
  }
  const download = (encrypted: boolean) =>
    run(async () => {
      const json = await backup(data, encrypted ? phrase() : undefined)
      const a = document.createElement('a')
      const src = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      a.href = src
      a.download =
        'forma-' + (encrypted ? 'encrypted-' : '') + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(src), 5000)
      say('Backup prepared. Check your downloads.')
    })
  const password = (
    <label>
      Backup passphrase
      <input
        type="password"
        ref={pass}
        name="backup-passphrase"
        autoComplete="new-password"
        placeholder="At least 10 characters…"
      />
    </label>
  )
  const storage = (
    <>
      <h3>Browser storage</h3>
      <p>
        Forma saves your records in this browser on this device. Clearing site data can erase them.
        Keep a separate backup.
      </p>
      <label className="row checkLine">
        <input
          type="checkbox"
          name="persist"
          checked={persist}
          onChange={(e) => {
            if (e.target.checked) save(data, true)
            else say('disable')
          }}
        />
        Save changes on this device
      </label>
      {message === 'disable' ? (
        <div className="stack">
          <p>
            Turning this off erases the saved copy. Your current session stays open until you reload
            or close it.
          </p>
          <div className="row wrap">
            <button className="chip danger" onClick={() => save(data, false)}>
              Erase saved copy
            </button>
            <button className="chip" onClick={() => say('')}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      <hr />
      <h3>Reset local data</h3>
      <p>
        The first launch includes sample records. Start fresh to clear all records, or restore a new
        set of examples. Both actions replace your current data.
      </p>
      <div className="row wrap">
        <Confirm text="Erase all data" action={() => save(seed(false), persist)}>
          Start fresh
        </Confirm>
        <Confirm text="Replace all data" action={() => save(seed(), persist)}>
          Restore examples
        </Confirm>
      </div>
    </>
  )
  const backups = (
    <>
      <h3>Export your records</h3>
      <p>
        Plain JSON is readable by anyone with the file. An encrypted backup needs your passphrase to
        open. Forma never saves it.
      </p>
      {password}
      <div className="row wrap">
        <button className="chip" onClick={() => download(false)}>
          <Download /> Export JSON
        </button>
        <button className="primary" onClick={() => download(true)}>
          <LockKeyhole /> Export encrypted
        </button>
      </div>
      <hr />
      <h3>Import a backup</h3>
      <p>For an encrypted file, enter its passphrase above.</p>
      <input
        aria-label="Backup file"
        type="file"
        name="backup"
        accept=".json,application/json"
        ref={file}
        onChange={() => preview(undefined)}
      />
      <button
        className="chip"
        onClick={() =>
          run(async () => {
            const f = file.current?.files?.[0]
            if (!f) throw Error('Choose a JSON backup first.')
            if (f.size > 16000000) throw Error('Choose a backup smaller than 16 MB.')
            preview(await restore(await f.text(), phrase()))
          })
        }
      >
        <Upload /> Review import
      </button>
    </>
  )
  const sync = (
    <>
      <h3>Manual self-hosted sync</h3>
      <p>
        Use your own server to transfer one encrypted snapshot at a time. Nothing runs in the
        background. Closing this panel disconnects the server.
      </p>
      <label className="row checkLine">
        <input
          type="checkbox"
          name="sync"
          checked={enable}
          onChange={(e) => {
            allow(e.target.checked)
            preview(undefined)
            say('')
          }}
        />
        Enable transfers for this session
      </label>
      {enable ? (
        <>
          <label>
            HTTPS or localhost endpoint
            <input
              type="url"
              ref={url}
              autoComplete="off"
              spellCheck={false}
              name="url"
              placeholder="https://your-server.example/forma…"
              onChange={() => preview(undefined)}
            />
          </label>
          {password}
          <p>
            Push replaces the server copy. Pull lets you review it before replacing local data. Use
            a trusted endpoint that accepts GET and PUT.
          </p>
          <div className="row wrap">
            <Confirm
              text="Replace server copy"
              action={() =>
                run(async () => {
                  const dest = endpoint(url.current!.value)
                  await transfer(dest, await backup(data, phrase()))
                  say('Encrypted snapshot sent.')
                })
              }
            >
              Push encrypted backup
            </Confirm>
            <button
              className="chip"
              onClick={() =>
                run(async () => {
                  const password = phrase()
                  if (!password) throw Error('Enter your backup passphrase.')
                  preview(await restore(await transfer(url.current!.value), password, true))
                })
              }
            >
              Pull backup
            </button>
          </div>
        </>
      ) : null}
    </>
  )
  const contents: Record<string, ReactNode> = { Storage: storage, Backups: backups, Sync: sync }
  return (
    <Dialog
      title="Settings & Data Vault"
      area="Overview"
      onClose={() => {
        if (!busy) close()
      }}
    >
      <div className="stack vault">
        <div className="row">
          <ShieldCheck size={18} />
          {persist && !warning ? 'Saved on this device' : 'Temporary session'}
        </div>
        {warning ? <p role="alert">{warning}</p> : null}
        <div className="seg">
          {Object.keys(contents).map((k) => (
            <button
              disabled={busy}
              key={k}
              aria-pressed={section === k}
              onClick={() => {
                set(k)
                say('')
                preview(undefined)
                allow(false)
              }}
            >
              {k}
            </button>
          ))}
        </div>
        <fieldset disabled={busy} key={section} className="stack">
          {contents[section]}
        </fieldset>
        {incoming ? (
          <div className="stack review">
            <h3>Replace local data?</h3>
            <p>
              This backup contains {incoming.tasks.length} daily tasks, {incoming.projects.length}{' '}
              projects, {incoming.days.length} split days and {Object.keys(incoming.logs).length}{' '}
              health logs. This replaces all current records.
            </p>
            <div className="row wrap">
              <button className="chip danger" onClick={() => save(incoming, persist)}>
                Replace local data
              </button>
              <button className="chip" onClick={() => preview(undefined)}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
        <div role="status">{busy ? 'Working…' : message === 'disable' ? '' : message}</div>
      </div>
    </Dialog>
  )
}
