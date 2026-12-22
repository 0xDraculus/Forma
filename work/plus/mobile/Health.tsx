import { useState } from 'react'
import { View } from 'react-native'
import Moon from 'lucide-react-native/icons/moon'
import Utensils from 'lucide-react-native/icons/utensils'
import Zap from 'lucide-react-native/icons/zap'
import { type Health, emptyHealth, meals, readiness, moods, uid, upsert } from './shared/model'
import { usePlan } from './state'
import {
  Button,
  Card,
  Columns,
  Heading,
  T,
  Tap,
  s,
  tones,
  muted,
  Field,
  Sheet,
  Choices,
  Glass,
  Remove,
  red,
} from './ui'
const tone = tones.Health
function useLog() {
  const { data, edit, date } = usePlan()
  const log = data.logs[date] ?? emptyHealth()
  const change = (patch: Partial<Health>) =>
    edit((d) => ({ logs: { ...d.logs, [date]: { ...(d.logs[date] ?? emptyHealth()), ...patch } } }))
  return { log, change }
}
type Meal = Health['meals'][number]
export function MealForm({ kind, meal }: { kind?: Meal['kind']; meal?: Meal }) {
  const { close } = usePlan(),
    { log, change } = useLog()
  const [type, setType] = useState<Meal['kind']>(meal?.kind ?? kind ?? 'Breakfast')
  const [tag, setTag] = useState(meal?.tag || 'No tag')
  const [note, setNote] = useState(meal?.note ?? '')
  return (
    <Sheet title={meal ? 'Edit meal' : 'Log meal'}>
      <Choices options={meals} value={type} tone={tone} onChange={setType} />
      <Choices
        label="Tag"
        options={['No tag', 'Balanced', 'Energizing', 'Fresh', 'Filling', 'Light', 'Protein-rich']}
        value={tag}
        tone={tone}
        onChange={setTag}
      />
      <Field label="Notes" value={note} onChangeText={setNote} multiline maxLength={240} />
      <Button
        title="Save meal"
        tone={tone}
        mode="solid"
        onPress={() => {
          change({
            meals: upsert(log.meals, {
              id: meal?.id ?? uid(),
              kind: type,
              note,
              tag: tag === 'No tag' ? '' : tag,
            }),
          })
          close()
        }}
      />
      {meal ? (
        <Remove
          onRemove={() => {
            change({ meals: log.meals.filter((m) => m.id !== meal.id) })
            close()
          }}
        />
      ) : null}
    </Sheet>
  )
}
function WaterEditor() {
  const { data, date, edit, close } = usePlan(),
    { log } = useLog()
  const [amount, water] = useState(String(log.water)),
    [goal, setGoal] = useState(String(data.goal))
  const valid =
    !!amount &&
    Number.isInteger(+amount) &&
    Number.isInteger(+goal) &&
    +goal >= 250 &&
    +goal <= 15000 &&
    +amount >= 0 &&
    +amount <= 100000
  return (
    <Sheet title="Water intake">
      <Field
        label="Logged amount (ml)"
        value={amount}
        onChangeText={water}
        keyboardType="number-pad"
      />
      <Field
        label="Daily goal (ml)"
        keyboardType="number-pad"
        value={goal}
        onChangeText={setGoal}
      />
      {!valid ? (
        <T color={red}>Use whole numbers. Enter a goal between 250 and 15,000 ml.</T>
      ) : null}
      <Button
        title="Save changes"
        tone={tone}
        mode="solid"
        disabled={!valid}
        onPress={() => {
          edit((d) => ({ goal: +goal, logs: { ...d.logs, [date]: { ...log, water: +amount } } }))
          close()
        }}
      />
    </Sheet>
  )
}
function Sleep() {
  const { close } = usePlan(),
    { log, change } = useLog()
  const [v, set] = useState(String(log.sleep ?? ''))
  return (
    <Sheet title="Sleep">
      <Field label="Hours of sleep" value={v} keyboardType="decimal-pad" onChangeText={set} />
      <Button
        title="Save sleep"
        disabled={!Number.isFinite(+v) || +v > 24 || +v < 0}
        onPress={() => {
          change({ sleep: v ? +v : null })
          close()
        }}
      />
    </Sheet>
  )
}
export function HealthView() {
  const { area, data, open, navigate } = usePlan(),
    { log, change } = useLog()
  const overview = area === 'Overview'
  const water = (
    <Card area="Health">
      <Heading
        area="Health"
        title={overview ? 'Health' : 'Hydration'}
        action={
          overview ? undefined : (
            <Button tone={tone} title="Edit goal" onPress={() => open(<WaterEditor />)} />
          )
        }
      />
      <View style={s.row}>
        <Glass fraction={log.water / data.goal} />
        <View style={[s.fill, { gap: 10 }]}>
          <Tap label="Edit water intake" onPress={() => open(<WaterEditor />)}>
            <T color={muted} size={13}>
              Water intake
            </T>
            <T size={23} bold>
              {log.water.toLocaleString('en-US')}{' '}
              <T size={13} color={muted}>
                / {data.goal.toLocaleString('en-US')} ml
              </T>
            </T>
          </Tap>
          <View style={s.wrap}>
            {[250, 500].map((n) => (
              <Tap
                key={n}
                disabled={log.water + n > 100000}
                label={'Add ' + n + ' ml'}
                style={[
                  s.button,
                  { paddingHorizontal: 9, backgroundColor: tone + '1b', borderColor: tone + '35' },
                ]}
                onPress={() => change({ water: log.water + n })}
              >
                <T color={tone} bold size={13}>
                  +{n} ml
                </T>
              </Tap>
            ))}
          </View>
        </View>
      </View>
      <View style={[s.row, s.divider]}>
        {(
          [
            [
              'Sleep',
              log.sleep === null ? 'Log' : log.sleep + ' h',
              Moon,
              tones.Study,
              () => open(<Sleep />),
            ],
            ['Meals', String(log.meals.length), Utensils, tones.Daily, () => open(<MealForm />)],
            ['Energy', log.energy ?? 'Log', Zap, tones.Sports, () => navigate('Health')],
          ] as const
        ).map(([name, value, Icon, c, fn]) => (
          <Tap
            key={name}
            label={name}
            onPress={fn}
            style={[s.fill, { alignItems: 'center', gap: 3 }]}
          >
            <View style={[s.row, { gap: 6 }]}>
              <Icon size={16} color={c} />
              <T bold>{value}</T>
            </View>
            <T size={12} color={muted}>
              {name}
            </T>
          </Tap>
        ))}
      </View>
    </Card>
  )
  return overview ? (
    water
  ) : (
    <Columns
      left={
        <>
          {water}
          <Card area="Health">
            <T size={20} bold>
              Recovery
            </T>
            <Button title="Log sleep" tone={tone} onPress={() => open(<Sleep />)} />
            <Choices
              label="Energy"
              tone={tone}
              options={moods}
              value={log.energy ?? ''}
              onChange={(energy) => change({ energy: log.energy === energy ? null : energy })}
            />
            <Choices
              label="Body readiness"
              tone={tone}
              options={readiness}
              value={log.body ?? ''}
              onChange={(body) => change({ body: log.body === body ? null : body })}
            />
          </Card>
        </>
      }
      right={
        <Card area="Health">
          <T size={20} bold>
            Meal log
          </T>
          <View style={s.wrap}>
            {meals.map((kind) => (
              <Button
                key={kind}
                title={kind}
                tone={tone}
                onPress={() => open(<MealForm kind={kind} />)}
              />
            ))}
          </View>
          {log.meals.map((m) => (
            <Tap
              label={'Edit ' + m.kind}
              key={m.id}
              style={s.divider}
              onPress={() => open(<MealForm meal={m} />)}
            >
              <T bold>{m.kind}</T>
              <T color={muted}>{[m.tag, m.note].filter(Boolean).join(' · ')}</T>
            </Tap>
          ))}
          {!log.meals.length ? <T color={muted}>Choose a meal to record it.</T> : null}
        </Card>
      }
    />
  )
}
