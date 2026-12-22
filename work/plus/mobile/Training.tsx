import { useDeferredValue, useEffect, useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import ArrowDown from 'lucide-react-native/icons/arrow-down'
import ArrowUp from 'lucide-react-native/icons/arrow-up'
import Play from 'lucide-react-native/icons/play'
import Timer from 'lucide-react-native/icons/timer'
import Moon from 'lucide-react-native/icons/moon'
import Svg, { Circle } from 'react-native-svg'
import {
  type Day,
  type Entry,
  type Exercise,
  type Session,
  planFor,
  minutes,
  format,
  upsert,
  uid,
  defaultEntry,
  total,
  toggle,
  move,
  levels,
  poses,
  muscles,
  gear,
} from './shared/model'
import { describe, groups, tools, gymIds } from './shared/library'
import { usePlan } from './state'
import {
  Button,
  T,
  Tap,
  s,
  Columns,
  Card,
  CheckMark,
  Choices,
  Remove,
  Heading,
  Field,
  mint,
  muted,
  Badge,
  Sheet,
  BodyArt,
  Art,
  red,
  line,
} from './ui'
function DayEditor({ day, choose }: { day?: Day; choose: (id: string) => void }) {
  const { edit, data, close } = usePlan()
  const [name, title] = useState(day?.name ?? ''),
    [focus, set] = useState(day?.focus ?? '')
  const [mode, select] = useState(day?.rest ? 'Rest' : 'Training')
  // A peer can append exercises while this sheet is open.
  const current = data.days.find((d) => d.id === day?.id)
  if (day && !current)
    return (
      <Sheet title="Day removed">
        <T>This day was removed on another device.</T>
      </Sheet>
    )
  return (
    <Sheet title={day ? 'Edit split day' : 'Add day'}>
      {!current?.entries.length ? (
        <Choices options={['Training', 'Rest']} value={mode} onChange={select} />
      ) : null}
      <Field
        label="Day name"
        value={name}
        onChangeText={title}
        placeholder={mode === 'Rest' ? 'Rest day' : 'Push day…'}
      />
      <Field label="Focus" maxLength={80} value={focus} onChangeText={set} />
      <Button
        title="Save day"
        mode="solid"
        disabled={!name.trim() && mode !== 'Rest'}
        onPress={() => {
          const next = {
            id: day?.id ?? uid(),
            name: name.trim() || 'Rest day',
            focus,
            rest: !current?.entries.length && mode === 'Rest',
            entries: current?.entries ?? [],
          }
          edit((d) => ({ days: upsert(d.days, next) }))
          choose(next.id)
          close()
        }}
      />
      {day && data.days.length > 1 ? (
        <Remove
          onRemove={() => {
            const days = data.days.filter((t) => t.id !== day.id)
            edit((d) => ({
              days,
              schedule: Object.fromEntries(
                Object.entries(d.schedule).filter(([, id]) => id !== day.id),
              ),
            }))
            choose(days[0].id)
            close()
          }}
        />
      ) : null}
    </Sheet>
  )
}
function Custom() {
  const { edit, close } = usePlan()
  const [name, set] = useState(''),
    [muscle, setGroup] = useState<Exercise['muscle']>('Chest'),
    [equipment, setGear] = useState<Exercise['gear']>('Bodyweight'),
    [level, setLevel] = useState<Exercise['level']>('Beginner'),
    [pose, setPose] = useState<Exercise['pose']>('pushup')
  const draft: Exercise = { id: 'preview', name: name.trim(), gear: equipment, muscle, level, pose }
  return (
    <Sheet title="Custom exercise">
      <Field label="Exercise name" value={name} onChangeText={set} />
      <Art move={draft} />
      <Choices label="Muscle" options={muscles} value={muscle} onChange={setGroup} />
      <Choices label="Equipment" options={gear} value={equipment} onChange={setGear} />
      <Choices label="Difficulty" options={levels} value={level} onChange={setLevel} />
      <Choices label="Illustration" options={poses} value={pose} onChange={setPose} />
      <Button
        title="Create exercise"
        mode="solid"
        disabled={!draft.name}
        onPress={() => {
          edit((d) => ({ exercises: [{ ...draft, id: uid() }, ...d.exercises] }))
          close()
        }}
      />
    </Sheet>
  )
}
type Selection = { day: Day; choose: (id: string) => void }
function EntryEditor({
  day,
  choose,
  exercise,
  entry,
}: Selection & { exercise: Exercise; entry?: Entry }) {
  const { data, edit, close } = usePlan()
  const [to, target] = useState(day.rest ? data.days.find((d) => !d.rest)?.id : day.id)
  const [draft, update] = useState(() => {
    const v = entry ?? defaultEntry(exercise.id)
    return {
      sets: String(v.sets),
      reps: String(v.reps),
      rest: String(v.rest),
      rpe: String(v.rpe),
      weight: String(v.weight),
    }
  })
  const fields = [
    ['sets', 'Sets', 1, 30],
    ['reps', 'Reps', 1, 500],
    ['rest', 'Rest (seconds)', 0, 1200],
    ['rpe', 'Target RPE', 0, 10],
    ['weight', 'Weight (kg)', 0, 2000],
  ] as const
  const valid = fields.every(
    ([k, , min, max]) =>
      draft[k].trim() &&
      +draft[k] >= min &&
      +draft[k] <= max &&
      (['weight', 'rpe'].includes(k) || Number.isInteger(+draft[k])),
  )
  const info = describe(exercise)
  const save = (id: string, entries: Entry[]) => {
    edit((d) => ({ days: d.days.map((v) => (v.id === id ? { ...v, entries } : v)) }))
    choose(id)
    close()
  }
  const dest = data.days.find((d) => d.id === to && !d.rest)
  return (
    <Sheet title={exercise.name}>
      <View style={{ alignItems: 'center' }}>
        <Art move={exercise} size={190} />
      </View>
      <T color={mint} size={14}>
        {info.muscle} · {info.gear} · {exercise.level}
      </T>
      {info.ar ? (
        <T color={muted} style={{ textAlign: 'right' }}>
          {info.ar}
        </T>
      ) : null}
      <T>{info.cue}</T>
      {!entry ? (
        <View style={s.wrap}>
          {data.days.map((d, i) =>
            d.rest ? null : (
              <Button
                key={d.id}
                title={'Day ' + (i + 1)}
                mode={d.id === to ? 'solid' : 'soft'}
                onPress={() => target(d.id)}
              />
            ),
          )}
        </View>
      ) : null}
      {dest ? (
        <T color={muted}>{dest.name}</T>
      ) : (
        <T color={red}>Add a training day to schedule this exercise.</T>
      )}
      <View style={s.wrap}>
        {fields.map(([k, label]) => (
          <View key={k} style={{ width: '48%' }}>
            <Field
              label={label}
              keyboardType="decimal-pad"
              value={draft[k]}
              onChangeText={(v) => update({ ...draft, [k]: v })}
            />
          </View>
        ))}
      </View>
      {!valid ? (
        <T color={red}>
          Use 1–30 sets, 1–500 reps, 0–1200 seconds of rest, RPE 0–10 and 0–2000 kg.
        </T>
      ) : null}
      <Button
        title={entry ? 'Save changes' : 'Add to workout'}
        mode="solid"
        disabled={!valid || !dest}
        onPress={() => {
          if (!dest) return
          const e = {
            id: entry?.id ?? uid(),
            exercise: exercise.id,
            sets: +draft.sets,
            reps: +draft.reps,
            rest: +draft.rest,
            weight: +draft.weight,
            rpe: +draft.rpe,
          }
          save(dest.id, upsert(dest.entries, e))
        }}
      />
      {entry && dest ? (
        <Remove
          onRemove={() =>
            save(
              dest.id,
              dest.entries.filter((v) => v.id !== entry.id),
            )
          }
        />
      ) : null}
    </Sheet>
  )
}
function Library({ day, choose }: Selection) {
  const { data, open } = usePlan()
  const [name, set] = useState(''),
    [group, pick] = useState('All groups'),
    [equipment, tool] = useState('All equipment'),
    [level, rank] = useState('All levels'),
    [gymOnly, setGymOnly] = useState(false),
    [show, expand] = useState(false),
    [page, to] = useState(0)
  const query = useDeferredValue(name.trim().toLowerCase())
  const found = data.exercises.filter((e) => {
    const info = describe(e)
    return (
      (!gymOnly || gymIds.has(e.id)) &&
      (group === 'All groups' || group === info.muscle) &&
      (equipment === 'All equipment' || equipment === info.gear) &&
      (level === 'All levels' || e.level === level) &&
      (e.name + ' ' + (info.ar ?? '')).toLowerCase().includes(query)
    )
  })
  const pages = Math.max(1, Math.ceil(found.length / 8)),
    current = Math.min(page, pages - 1)
  const width = useWindowDimensions().width
  return (
    <Card area="Sports">
      <View style={s.row}>
        <T bold size={19} style={s.fill}>
          Exercise library
        </T>
        <Button title="Custom" onPress={() => open(<Custom />)} />
      </View>
      <Field
        label={'Search ' + data.exercises.length + ' exercises'}
        placeholder="Search exercises…"
        value={name}
        onChangeText={(v) => {
          to(0)
          set(v)
        }}
      />
      <View style={s.wrap}>
        <Tap
          label="Gym 100"
          selected={gymOnly}
          onPress={() => {
            setGymOnly((v) => !v)
            to(0)
          }}
          style={[
            s.button,
            { backgroundColor: gymOnly ? mint : '#60f4cb16', borderColor: '#60f4cb38' },
          ]}
        >
          <T bold size={13} color={gymOnly ? '#092021' : mint}>
            Gym 100
          </T>
        </Tap>
        <Button title={show ? 'Hide filters' : 'Filters'} onPress={() => expand(!show)} />
        <T color={muted} size={13}>
          {found.length} matches
        </T>
      </View>
      {show ? (
        <>
          <Choices
            options={['All groups', ...groups]}
            value={group}
            onChange={(v) => {
              pick(v)
              to(0)
            }}
          />
          <Choices
            options={['All equipment', ...tools]}
            value={equipment}
            onChange={(v) => {
              tool(v)
              to(0)
            }}
          />
          <Choices
            options={['All levels', ...levels]}
            value={level}
            onChange={(v) => {
              rank(v)
              to(0)
            }}
          />
        </>
      ) : null}
      {!found.length ? (
        <Button
          title="Clear filters"
          onPress={() => {
            set('')
            setGymOnly(false)
            pick('All groups')
            tool('All equipment')
            rank('All levels')
          }}
        />
      ) : null}
      <View style={s.wrap}>
        {found.slice(current * 8, current * 8 + 8).map((ex) => (
          <Tap
            key={ex.id}
            label={'Add ' + ex.name}
            onPress={() => open(<EntryEditor exercise={ex} day={day} choose={choose} />)}
            style={{
              width: width < 355 ? '100%' : '48%',
              alignSelf: 'stretch',
              borderWidth: 1,
              borderRadius: 21,
              borderColor: line,
              backgroundColor: '#1dd8ae09',
              padding: 10,
              gap: 5,
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Art move={ex} size={116} />
            </View>
            <T bold size={14}>
              {ex.name}
            </T>
            <T color={mint} size={12}>
              {describe(ex).muscle}
            </T>
            <T color={muted} size={12}>
              {describe(ex).gear} · {ex.level}
            </T>
          </Tap>
        ))}
      </View>
      {pages > 1 ? (
        <View style={[s.wrap, { justifyContent: 'space-between' }]}>
          <Button title="Previous" disabled={!current} onPress={() => to(current - 1)} />
          <T>
            {current + 1} / {pages}
          </T>
          <Button title="Next" disabled={current + 1 >= pages} onPress={() => to(current + 1)} />
        </View>
      ) : null}
    </Card>
  )
}
function TimerRing({ session }: { session: Session }) {
  const { edit } = usePlan()
  const [now, set] = useState(Date.now)
  useEffect(() => {
    set(Date.now())
    if (!session.until) return
    const timer = setInterval(() => {
      set(Date.now())
      if (Date.now() > session.until) clearInterval(timer)
    }, 300)
    return () => clearInterval(timer)
  }, [session.until])
  const seconds = Math.max(0, Math.min(session.interval, Math.ceil((session.until - now) / 1000)))
  return (
    <View style={s.row}>
      <View style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={72} height={72} style={{ position: 'absolute' }}>
          <Circle cx={36} cy={36} r={30} stroke={line} strokeWidth={5} fill="none" />
          <Circle
            cx={36}
            cy={36}
            r={30}
            stroke={mint}
            strokeWidth={5}
            strokeDasharray={[(188.5 * seconds) / (session.interval || 1), 189]}
            transform="rotate(-90 36 36)"
            fill="none"
          />
        </Svg>
        <T bold>{seconds}s</T>
      </View>
      <T style={s.fill}>{seconds ? 'Rest timer' : 'Ready'}</T>
      {seconds ? (
        <Button
          title="Skip rest"
          onPress={() => edit((d) => ({ active: { ...d.active!, until: 0 } }))}
        />
      ) : null}
    </View>
  )
}
const config = (e: Entry) =>
  [
    e.sets + ' × ' + e.reps + ' reps',
    e.rest + 's rest',
    e.weight ? e.weight + ' kg' : '',
    e.rpe ? 'RPE ' + e.rpe : '',
  ]
    .filter(Boolean)
    .join(' · ')
export function Workout() {
  const { data, edit, close } = usePlan()
  const session = data.active
  if (!session)
    return (
      <Sheet title="Workout ended">
        <T>This session has finished on another device.</T>
      </Sheet>
    )
  const { day, checked } = session
  return (
    <Sheet title={day.name}>
      <T>
        {checked.length} of {total(day)} sets complete
      </T>
      <TimerRing session={session} />
      {day.entries.map((e) => {
        const x = data.exercises.find((v) => v.id === e.exercise)!
        return (
          <View style={s.divider} key={e.id}>
            <View style={s.row}>
              <Art move={x} size={75} />
              <View style={s.fill}>
                <T bold>{x.name}</T>
                <T color={muted} size={13}>
                  {config(e)}
                </T>
              </View>
            </View>
            <View style={s.wrap}>
              {Array.from({ length: e.sets }, (_, i) => {
                const key = e.id + '-' + i,
                  done = checked.includes(key)
                return (
                  <View key={i} style={s.row}>
                    <CheckMark
                      label={x.name + ' set ' + (i + 1)}
                      tone={mint}
                      done={done}
                      press={() => {
                        const next = toggle(checked, key)
                        edit(() => ({
                          active: {
                            ...session,
                            checked: next,
                            interval: e.rest,
                            until:
                              done || !e.rest || next.length === total(day)
                                ? 0
                                : Date.now() + e.rest * 1000,
                          },
                        }))
                      }}
                    />
                    <T>{i + 1}</T>
                  </View>
                )
              })}
            </View>
          </View>
        )
      })}
      <Button
        title="Finish workout"
        mode="solid"
        disabled={!checked.length}
        onPress={() => {
          edit((d) => ({
            active: null,
            history: [
              {
                id: uid(),
                name: day.name,
                date: session.date,
                sets: checked.length,
                duration: Math.max(0, Math.round((Date.now() - session.started) / 1000)),
              },
              ...d.history,
            ],
          }))
          close()
        }}
      />
      <T color={muted}>Closing keeps this session. Delete to discard the session.</T>
      <Remove
        onRemove={() => {
          edit(() => ({ active: null }))
          close()
        }}
      />
    </Sheet>
  )
}
export function WorkoutCard({ chosen }: { chosen?: Day }) {
  const { data, date, open, edit, navigate, area } = usePlan()
  const day = chosen ?? planFor(data, date)
  const active = data.active
  const available = !day.rest && day.entries.length > 0
  const first = data.exercises.find((e) => e.id === day.entries[0]?.exercise)
  return (
    <Card area="Sports">
      {area === 'Overview' ? <Heading title="Workout" area="Sports" /> : null}
      <View style={{ position: 'absolute', right: -26, bottom: 2, opacity: 0.86 }}>
        {day.rest ? (
          <Moon color={mint} size={140} />
        ) : first && first.muscle !== 'Chest' ? (
          <Art move={first} size={175} />
        ) : (
          <BodyArt />
        )}
      </View>
      <View style={{ alignSelf: 'flex-start' }}>
        <Badge color={mint} text={'Day ' + (data.days.indexOf(day) + 1)} />
      </View>
      <View style={{ width: '60%', gap: 6 }}>
        <T size={25} bold>
          {day.name}
        </T>
        <T size={13} color={muted}>
          {day.focus || 'Custom routine'}
        </T>
        {day.rest ? null : (
          <T size={13}>
            {day.entries.length} exercises · {minutes(day)} min
          </T>
        )}
      </View>
      <View style={s.wrap}>
        {available || active ? (
          <Button
            title={active ? 'Resume workout' : 'Start workout'}
            icon={<Play size={15} fill="#06211e" color="#06211e" />}
            mode="solid"
            onPress={() => {
              if (!active)
                edit(() => ({
                  active: { date, day, started: Date.now(), checked: [], interval: 0, until: 0 },
                }))
              open(<Workout />)
            }}
          />
        ) : area === 'Overview' ? (
          <Button title="Plan workout" mode="solid" onPress={() => navigate('Sports')} />
        ) : null}
      </View>
    </Card>
  )
}
function History() {
  const { data } = usePlan()
  return (
    <Sheet title="Workout history">
      {data.history.length ? (
        data.history.map((h) => (
          <View key={h.id} style={s.divider}>
            <T bold>{h.name}</T>
            <T color={muted}>
              {format(h.date)} · {h.sets} sets · {Math.floor(h.duration / 60)} min {h.duration % 60}{' '}
              s
            </T>
          </View>
        ))
      ) : (
        <T>Finish a workout to see it here.</T>
      )}
    </Sheet>
  )
}
export function Training() {
  const { data, date, open, edit } = usePlan()
  const planned = planFor(data, date)
  const [id, choose] = useState(planned.id)
  const day = data.days.find((d) => d.id === id) ?? planned,
    index = data.days.indexOf(day)
  const order = (n: number) => edit((d) => ({ days: move(d.days, index, index + n) }))
  const reorder = (i: number, to: number) =>
    edit((d) => ({ days: upsert(d.days, { ...day, entries: move(day.entries, i, to) }) }))
  return (
    <Columns
      left={
        <>
          <Card area="Sports">
            <View style={s.row}>
              <T size={19} bold style={s.fill}>
                Workout split
              </T>
              <Button title="Add day" onPress={() => open(<DayEditor choose={choose} />)} />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {data.days.map((v, i) => (
                <Button
                  key={v.id}
                  title={(v.rest ? 'Rest ' : 'Day ') + (i + 1)}
                  mode={day.id === v.id ? 'solid' : 'ghost'}
                  onPress={() => choose(v.id)}
                />
              ))}
            </ScrollView>
            <View style={s.wrap}>
              <Button title="Edit" onPress={() => open(<DayEditor day={day} choose={choose} />)} />
              <Button
                title="Duplicate"
                onPress={() => {
                  const copy = {
                    ...day,
                    id: uid(),
                    entries: day.entries.map((e) => ({ ...e, id: uid() })),
                  }
                  edit((d) => ({ days: [...d.days, copy] }))
                  choose(copy.id)
                }}
              />
              <Button title="Earlier" disabled={!index} onPress={() => order(-1)} />
              <Button
                title="Later"
                disabled={index === data.days.length - 1}
                onPress={() => order(1)}
              />
            </View>
            {planned.id === day.id ? (
              <T color={muted}>Scheduled for {format(date)}</T>
            ) : (
              <Button
                title={'Plan for ' + format(date)}
                onPress={() => edit((d) => ({ schedule: { ...d.schedule, [date]: day.id } }))}
              />
            )}
          </Card>
          <WorkoutCard chosen={day} />
          <Card area="Sports">
            <View style={s.row}>
              <T bold size={19} style={s.fill}>
                Exercises
              </T>
              <Button
                title="History"
                icon={<Timer color={mint} size={17} />}
                onPress={() => open(<History />)}
              />
            </View>
            {day.entries.map((e, i) => {
              const x = data.exercises.find((v) => v.id === e.exercise)!
              return (
                <View key={e.id} style={[s.row, s.divider]}>
                  <Tap
                    label={'Edit ' + x.name}
                    style={s.fill}
                    onPress={() =>
                      open(<EntryEditor day={day} choose={choose} exercise={x} entry={e} />)
                    }
                  >
                    <T bold>{x.name}</T>
                    <T color={muted} size={12}>
                      {config(e)}
                    </T>
                  </Tap>
                  <Tap
                    label={'Move ' + x.name + ' up'}
                    disabled={!i}
                    onPress={() => reorder(i, i - 1)}
                    style={[s.icon, { width: 44 }]}
                  >
                    <ArrowUp color={mint} size={19} />
                  </Tap>
                  <Tap
                    label={'Move ' + x.name + ' down'}
                    disabled={i === day.entries.length - 1}
                    onPress={() => reorder(i, i + 1)}
                    style={[s.icon, { width: 44 }]}
                  >
                    <ArrowDown color={mint} size={19} />
                  </Tap>
                </View>
              )
            })}
            {!day.entries.length ? (
              <T color={muted}>{day.rest ? 'Rest day' : 'Choose a movement in the library.'}</T>
            ) : null}
          </Card>
        </>
      }
      right={<Library day={day} choose={choose} />}
    />
  )
}
