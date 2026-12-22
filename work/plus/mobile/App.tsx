import { useState } from 'react'
import { View, ScrollView, Switch, StyleSheet, useWindowDimensions } from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { BlurView } from 'expo-blur'
import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'
import Svg, { Path } from 'react-native-svg'
import Settings from 'lucide-react-native/icons/settings'
import ChevronLeft from 'lucide-react-native/icons/chevron-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import Plus from 'lucide-react-native/icons/plus'
import Play from 'lucide-react-native/icons/play'
import CalendarDays from 'lucide-react-native/icons/calendar-days'
import Wifi from 'lucide-react-native/icons/wifi'
import { areas, format, dayKey, shift, type Area } from './shared/model'
import { Provider, usePlan } from './state'
import { Daily, PlanCard, Projects, ProjectEditor, TaskEditor, ItemEditor, isDate } from './Plans'
import { HealthView, MealForm } from './Health'
import { Training, WorkoutCard, Workout } from './Training'
import {
  s,
  T,
  Tap,
  mint,
  tones,
  Sheet,
  Field,
  Button,
  icons,
  useWide,
  muted,
  fg,
  line,
  Columns,
  Reveal,
  red,
} from './ui'
function Vault() {
  const { status, home, automatic, enable, sync, disconnect, busy, paired } = usePlan()
  const [form, set] = useState({ ...home.current })
  function update(k: keyof typeof form, v: string) {
    const next = { ...form, [k]: v }
    disconnect()
    set(next)
    home.current = { ...next }
  }
  return (
    <Sheet title="Settings & Data Vault">
      <View style={s.row}>
        <Wifi color={mint} size={21} />
        <T bold size={19}>
          Home network
        </T>
      </View>
      <T color={muted} size={14}>
        Connect to your home Wi-Fi and enter the details shown by the bridge on your computer.
      </T>
      <View style={s.row}>
        <View style={{ flex: 2 }}>
          <Field
            label="Home host IP"
            editable={!busy}
            value={form.host}
            onChangeText={(v) => update('host', v.trim())}
            placeholder="192.168.1.20"
            keyboardType="numbers-and-punctuation"
          />
        </View>
        <View style={s.fill}>
          <Field
            label="Port"
            editable={!busy}
            value={form.port}
            keyboardType="number-pad"
            maxLength={5}
            onChangeText={(v) => update('port', v)}
          />
        </View>
      </View>
      <Field
        label="Pairing code"
        editable={!busy}
        secureTextEntry
        autoComplete="off"
        value={form.code}
        onChangeText={(v) => update('code', v)}
        placeholder="8 groups from the bridge…"
      />
      <View style={s.row}>
        <T style={s.fill} bold>
          Auto-sync
        </T>
        <Switch
          accessibilityLabel="Auto-sync"
          disabled={busy}
          trackColor={{ true: '#1a896e' }}
          value={automatic}
          onValueChange={(v) => {
            enable(v)
            if (v) void sync()
          }}
        />
      </View>
      <T size={14} color={paired ? mint : fg}>
        {status}
      </T>
      <Button
        title={busy ? 'Syncing…' : 'Sync now'}
        disabled={busy}
        mode="solid"
        onPress={() => void sync()}
      />
      <Button
        title="Disconnect"
        disabled={busy}
        onPress={() => {
          disconnect()
          set({ ...home.current })
        }}
      />
      <T size={13} color={muted}>
        Sync merges records and deletions. Automatic sync runs every 5 seconds while Forma is
        active. The pairing code stays in memory until you disconnect or restart the app.
      </T>
      <View style={s.divider}>
        <T bold>Local storage</T>
        <T color={muted} size={13}>
          Your records stay available offline on this device. For a portable backup, sync to the
          desktop and use Backups in its Data Vault.
        </T>
      </View>
    </Sheet>
  )
}
function DateEditor() {
  const { date, setDate, close } = usePlan()
  const [when, set] = useState(date)
  return (
    <Sheet title="Choose date">
      <Field label="Date (YYYY-MM-DD)" value={when} onChangeText={set} />
      <Button
        title="Show date"
        mode="solid"
        disabled={!isDate(when)}
        onPress={() => {
          setDate(when)
          close()
        }}
      />
      <Button
        title="Today"
        onPress={() => {
          setDate(dayKey())
          close()
        }}
      />
    </Sheet>
  )
}
function AddMenu() {
  const { date, open, navigate } = usePlan()
  return (
    <Sheet title="Quick add">
      <Button
        title="Daily task"
        tone={tones.Daily}
        onPress={() => open(<TaskEditor day={date} />)}
      />
      <Button title="Plan workout" onPress={() => navigate('Sports')} />
      {(['Study', 'Work'] as const).map((area) => (
        <View key={area} style={s.stack}>
          <Button
            title={area + ' task'}
            tone={tones[area]}
            onPress={() => open(<ItemEditor area={area} />)}
          />
          <Button
            title={area + ' project'}
            tone={tones[area]}
            onPress={() => open(<ProjectEditor area={area} />)}
          />
        </View>
      ))}
      <Button title="Meal" tone={tones.Health} onPress={() => open(<MealForm />)} />
    </Sheet>
  )
}
function Dock() {
  const { area, navigate } = usePlan(),
    wide = useWide()
  const bottom = useSafeAreaInsets().bottom
  return (
    <View
      style={[
        {
          backgroundColor: '#151c27ec',
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: '#ffffff29',
          borderRadius: 30,
          flexDirection: 'row',
          padding: 5,
        },
        wide
          ? { alignSelf: 'center', maxWidth: 790, width: '97%' }
          : { position: 'absolute', left: 8, right: 8, bottom: Math.max(bottom, 10) },
      ]}
    >
      <BlurView intensity={48} tint="dark" style={StyleSheet.absoluteFill} />
      {areas.map((a) => {
        const active = area === a,
          color = active ? mint : muted,
          Icon = icons[a]
        return (
          <Tap
            label={a}
            key={a}
            onPress={() => navigate(a)}
            selected={active}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: wide ? 6 : 3,
              paddingVertical: 9,
              borderRadius: 24,
              flexDirection: wide ? 'row' : 'column',
              backgroundColor: active ? '#66ffd41c' : 'transparent',
              borderWidth: 1,
              borderColor: active ? '#68f3ce33' : 'transparent',
            }}
          >
            <Icon size={wide ? 18 : 20} color={color} />
            <T color={color} bold size={wide ? 13 : 11}>
              {!wide && a === 'Overview' ? 'Home' : a}
            </T>
          </Tap>
        )
      })}
    </View>
  )
}
function Main({ area }: { area: Area }) {
  const { date } = usePlan()
  const large = useWindowDimensions().width >= 1120
  if (area === 'Daily') return <Daily />
  if (area === 'Study' || area === 'Work') return <Projects area={area} />
  if (area === 'Sports') return <Training key={date} />
  if (area === 'Health') return <HealthView />
  if (large)
    return (
      <View style={{ flexDirection: 'row', gap: 17 }}>
        <View style={s.column}>
          <PlanCard />
        </View>
        <View style={s.column}>
          <WorkoutCard />
          <Projects area="Study" />
        </View>
        <View style={s.column}>
          <HealthView />
          <Projects area="Work" />
        </View>
      </View>
    )
  return (
    <Columns
      left={
        <>
          <PlanCard />
          <WorkoutCard />
        </>
      }
      right={
        <>
          <HealthView />
          <Projects area="Study" />
          <Projects area="Work" />
        </>
      }
    />
  )
}
function Shell() {
  const { area, date, data, modal, warning, open, setDate, paired, automatic } = usePlan(),
    wide = useWide()
  const insets = useSafeAreaInsets()
  const title =
    area === 'Overview'
      ? date === dayKey()
        ? 'Today'
        : format(date, { weekday: 'long' })
      : area === 'Daily'
        ? 'Daily plan'
        : area === 'Sports'
          ? 'Workouts'
          : area
  const tone = tones[area]
  if (!data)
    return (
      <SafeAreaView style={[s.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <T>{warning || 'Opening Forma…'}</T>
      </SafeAreaView>
    )
  return (
    <View style={s.bg}>
      <LinearGradient
        colors={['#0d1c23', '#0a0d15', '#121021']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={s.fill} edges={['left', 'right', 'top']}>
        <View style={[s.row, { marginHorizontal: wide ? 26 : 16, paddingVertical: 9 }]}>
          <Svg width={33} height={34} viewBox="0 0 40 40">
            <Path
              fill={mint}
              d="M1 34 15.6 8.6Q17.2 5.5 21 5.5H39L35.2 12Q34 14 30.5 14H23L13 31Q11 34 7.6 34Z"
            />
            <Path fill="#3bdcc9" d="M17 34 26 18H35L27.5 31Q26 34 22.5 34Z" />
          </Svg>
          <T bold size={24} style={s.fill}>
            Forma
          </T>
          <Tap
            label="Connection status"
            style={[s.row, { gap: 6 }]}
            onPress={() => open(<Vault />)}
          >
            {paired ? <Wifi size={16} color={mint} /> : <ShieldCheck size={16} color={mint} />}
            <T size={12} color={muted}>
              {paired ? 'Paired' : automatic ? 'Reconnecting' : 'Local only'}
            </T>
          </Tap>
          <Tap
            label="Settings and Data Vault"
            style={[
              s.icon,
              {
                borderWidth: 1,
                borderColor: line,
                backgroundColor: '#ffffff0c',
                width: 44,
                borderRadius: 26,
              },
            ]}
            onPress={() => open(<Vault />)}
          >
            <Settings color={fg} size={19} />
          </Tap>
        </View>
        {wide ? <Dock /> : null}
        <ScrollView
          key={area}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: wide ? 26 : 14,
            paddingTop: wide ? 24 : 12,
            gap: 14,
            paddingBottom: insets.bottom + (wide ? 35 : 104),
            maxWidth: 1400,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {warning ? <T color={red}>{warning}</T> : null}
          <View style={s.row}>
            <T size={wide ? 36 : 29} bold style={s.fill}>
              {title}
            </T>
            {data.active ? (
              <Tap label="Resume workout" style={s.icon} onPress={() => open(<Workout />)}>
                <Play color={mint} size={18} />
              </Tap>
            ) : null}
            <Button
              title="Quick add"
              mode="solid"
              tone={tone}
              icon={<Plus size={18} color="#081320" />}
              onPress={() => open(<AddMenu />)}
            />
          </View>
          <View style={[s.row, { justifyContent: wide ? 'flex-start' : 'space-between' }]}>
            <Tap
              style={[s.icon, { width: 44, borderRadius: 22, backgroundColor: '#ffffff09' }]}
              label="Previous day"
              onPress={() => setDate(shift(date, -1))}
            >
              <ChevronLeft color={muted} size={20} />
            </Tap>
            <Tap
              style={[s.row, { flexShrink: 1 }]}
              label="Choose date"
              onPress={() => open(<DateEditor />)}
            >
              <CalendarDays size={17} color={muted} />
              <T color={muted} size={14}>
                {format(date, { weekday: 'long', day: 'numeric', month: 'long' })}
              </T>
            </Tap>
            <Tap
              style={[s.icon, { width: 44, borderRadius: 22, backgroundColor: '#ffffff09' }]}
              label="Next day"
              onPress={() => setDate(shift(date, 1))}
            >
              <ChevronRight color={muted} size={20} />
            </Tap>
          </View>
          <Reveal>
            <Main area={area} />
          </Reveal>
        </ScrollView>
        {!wide ? <Dock /> : null}
        {modal}
      </SafeAreaView>
    </View>
  )
}
export default function App() {
  const [ready, error] = useFonts({
    Manrope: require('@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf'),
    ManropeBold: require('@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf'),
  })
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {ready || error ? (
        <Provider>
          <Shell />
        </Provider>
      ) : (
        <View style={s.bg} />
      )}
    </SafeAreaProvider>
  )
}
