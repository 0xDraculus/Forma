import { ViewTransition } from 'react'
import { Apple, Droplets, Moon, Plus, Utensils, Zap, HeartPulse, Pencil } from 'lucide-react'
import { emptyHealth, meals, moods, readiness, uid, upsert, type Health } from './model'
import { useApp } from './store'
import { Add, Confirm, Dialog, NoItems, Options, PanelHeader, read } from './ui'
import { WaterGlass } from './Artwork'
type Meal = Health['meals'][number]
function useLog() {
  const { data, date } = useApp()
  return data.logs[date] ?? emptyHealth()
}
export function MealForm({ kind, meal }: { kind?: Meal['kind']; meal?: Meal }) {
  const { log, close } = useApp()
  const record = useLog()
  return (
    <Dialog title={meal ? 'Edit meal' : 'Log meal'} area="Health">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          log({
            meals: upsert(record.meals, {
              id: meal?.id ?? uid(),
              kind: read(f, 'kind') as Meal['kind'],
              tag: read(f, 'tag'),
              note: read(f, 'note'),
            }),
          })
          close()
        }}
      >
        <label>
          Meal
          <select name="kind" defaultValue={meal?.kind ?? kind}>
            <Options values={meals} />
          </select>
        </label>
        <label>
          Tag
          <select name="tag" defaultValue={meal?.tag ?? ''}>
            <option value="">No tag</option>
            <Options
              values={['Balanced', 'Energizing', 'Light', 'Filling', 'Fresh', 'Protein-rich']}
            />
          </select>
        </label>
        <label>
          Notes (optional)
          <textarea
            name="note"
            rows={3}
            maxLength={240}
            placeholder="Rice bowl with greens…"
            defaultValue={meal?.note}
          />
        </label>
        <div className="row wrap">
          {meal ? (
            <Confirm
              action={() => {
                log({ meals: record.meals.filter((m) => m.id !== meal.id) })
                close()
              }}
              text="Remove meal"
            >
              Remove
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">Save meal</button>
        </div>
      </form>
    </Dialog>
  )
}
function WaterForm() {
  const { data, update, date, close } = useApp()
  const record = useLog()
  return (
    <Dialog title="Water intake" area="Health">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          update({
            goal: Number(f.get('goal')),
            logs: { ...data.logs, [date]: { ...record, water: Number(f.get('water')) } },
          })
          close()
        }}
      >
        <label>
          Logged amount (ml)
          <input
            name="water"
            type="number"
            required
            min="0"
            max="100000"
            defaultValue={record.water}
          />
        </label>
        <label>
          Daily goal (ml)
          <input
            name="goal"
            type="number"
            required
            min="250"
            max="15000"
            defaultValue={data.goal}
          />
        </label>
        <button className="primary">Save changes</button>
      </form>
    </Dialog>
  )
}
function Water() {
  const { data, open, log } = useApp()
  const { water } = useLog()
  return (
    <div className="water">
      <ViewTransition name="water-glass" default="none" share="morph">
        <WaterGlass value={water / data.goal} />
      </ViewTransition>
      <div className="stack">
        <button
          className="unstyled"
          onClick={() => open(<WaterForm />)}
          aria-label="Edit water intake and goal"
        >
          <span className="waterLabel">Water intake</span>
          <span className="amount" aria-live="polite">
            <b>{water.toLocaleString('en-US')}</b> / {data.goal.toLocaleString('en-US')} ml
          </span>
        </button>
        <div className="row">
          {[250, 500].map((v) => (
            <button
              key={v}
              className="chip"
              disabled={water + v > 100000}
              onClick={() => log({ water: water + v })}
            >
              <Plus size={14} />
              {v} ml
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
export function HealthPanel() {
  const { open } = useApp()
  const record = useLog()
  return (
    <section className="panel healthPanel" data-area="Health">
      <PanelHeader area="Health" />
      <Water />
      <div className="vitals">
        <a href="#health">
          <Moon size={17} />
          <strong>{record.sleep === null ? 'Log' : record.sleep + ' h'}</strong>
          <small>Sleep</small>
        </a>
        <button onClick={() => open(<MealForm />)}>
          <Utensils size={17} />
          <strong>{record.meals.length}</strong>
          <small>Meals</small>
        </button>
        <a href="#health">
          <Zap size={17} />
          <strong>{record.energy ?? 'Log'}</strong>
          <small>Energy</small>
        </a>
      </div>
    </section>
  )
}
export function HealthPage() {
  const { open, log } = useApp()
  const record = useLog()
  return (
    <div className="healthGrid">
      <section className="panel healthPanel">
        <div className="row">
          <Droplets />
          <h2>Hydration</h2>
          <div className="spacer" />
          <button className="chip" onClick={() => open(<WaterForm />)}>
            <Pencil /> Edit goal
          </button>
        </div>
        <Water />
      </section>
      <section className="panel stack mealPanel">
        <div className="row">
          <Apple />
          <h2>Meal log</h2>
          <div className="spacer" />
          <Add onClick={() => open(<MealForm />)}>Log meal</Add>
        </div>
        <div className="row wrap">
          {meals.map((m) => (
            <button key={m} className="chip" onClick={() => open(<MealForm kind={m} />)}>
              {m}
            </button>
          ))}
        </div>
        {record.meals.map((m) => (
          <button className="summaryRow" key={m.id} onClick={() => open(<MealForm meal={m} />)}>
            <span className="emblem">
              <Utensils />
            </span>
            <span className="grow">
              <strong>{m.kind}</strong>
              <small>{[m.tag, m.note].filter(Boolean).join(' · ')}</small>
            </span>
            <Pencil size={16} />
          </button>
        ))}
        {!record.meals.length ? <NoItems>Choose a meal to log it.</NoItems> : null}
      </section>
      <section className="panel stack">
        <div className="row">
          <HeartPulse />
          <h2>Recovery</h2>
        </div>
        <label>
          Hours of sleep
          <select
            name="sleep"
            value={record.sleep ?? ''}
            onChange={(e) => log({ sleep: e.target.value === '' ? null : Number(e.target.value) })}
          >
            <option value="">Unlogged</option>
            {Array.from({ length: 49 }, (_, i) => (
              <option key={i} value={i / 2}>
                {i / 2} h
              </option>
            ))}
          </select>
        </label>
        <div className="stack">
          <strong>Energy</strong>
          <div className="row wrap">
            {moods.map((m) => (
              <button
                key={m}
                className="chip"
                aria-pressed={record.energy === m}
                onClick={() => log({ energy: record.energy === m ? null : m })}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          <strong>Body readiness</strong>
          <div className="row wrap">
            {readiness.map((r) => (
              <button
                key={r}
                className="chip"
                aria-pressed={record.body === r}
                onClick={() => log({ body: record.body === r ? null : r })}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
