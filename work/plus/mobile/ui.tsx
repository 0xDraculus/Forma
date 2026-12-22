import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  AccessibilityInfo,
  Animated,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  Modal,
  useWindowDimensions,
  type TextStyle,
  type ViewStyle,
  type TextInputProps,
  type StyleProp,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { SvgXml } from 'react-native-svg'
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right'
import CalendarCheck from 'lucide-react-native/icons/calendar-check'
import LayoutGrid from 'lucide-react-native/icons/layout-grid'
import GraduationCap from 'lucide-react-native/icons/graduation-cap'
import HeartPulse from 'lucide-react-native/icons/heart-pulse'
import Dumbbell from 'lucide-react-native/icons/dumbbell'
import BriefcaseBusiness from 'lucide-react-native/icons/briefcase-business'
import Check from 'lucide-react-native/icons/check'
import X from 'lucide-react-native/icons/x'
import Trash2 from 'lucide-react-native/icons/trash-2'
import { usePlan } from './state'
import { type Area, type Exercise } from './shared/model'
import { svg } from './shared/art'
import original from './shared/original-art.json'
export const tones = {
  Overview: '#68f3ce',
  Sports: '#68f3ce',
  Daily: '#ffba79',
  Study: '#bd9aff',
  Work: '#80baff',
  Health: '#61e4ee',
}
export const icons = {
  Overview: LayoutGrid,
  Sports: Dumbbell,
  Daily: CalendarCheck,
  Study: GraduationCap,
  Work: BriefcaseBusiness,
  Health: HeartPulse,
}
export const fg = '#f5f7fc',
  muted = '#b3bed0',
  line = '#ffffff1f',
  mint = tones.Overview,
  red = '#ff9f98'
export const wideAt = 740
export const useWide = () => useWindowDimensions().width >= wideAt
export function T({
  children,
  size = 15,
  color = fg,
  bold = false,
  style,
}: {
  children: ReactNode
  size?: number
  color?: string
  bold?: boolean
  style?: StyleProp<TextStyle>
}) {
  return (
    <Text
      style={[
        {
          color,
          fontFamily: bold ? 'ManropeBold' : 'Manrope',
          fontSize: size,
          letterSpacing: bold ? -size * 0.025 : 0,
          flexShrink: 1,
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}
export const s = StyleSheet.create({
  fill: { flex: 1 },
  bg: { flex: 1, backgroundColor: '#080b11' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  stack: { gap: 14 },
  column: { flex: 1, gap: 16, minWidth: 0 },
  card: {
    padding: 18,
    gap: 13,
    borderWidth: 1,
    borderColor: line,
    borderTopColor: '#ffffff30',
    backgroundColor: '#ffffff0c',
    borderRadius: 27,
    overflow: 'hidden',
  },
  divider: { borderTopWidth: 1, borderColor: '#ffffff15', paddingTop: 12 },
  icon: { width: 40, height: 40, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 46,
    minWidth: 46,
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 28,
    gap: 6,
    flexDirection: 'row',
    borderWidth: 1,
  },
  input: {
    fontSize: 16,
    color: fg,
    fontFamily: 'Manrope',
    padding: 12,
    minHeight: 48,
    backgroundColor: '#090f19',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#ffffff28',
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '94%',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: '#141b27',
    borderColor: '#ffffff23',
    borderWidth: 1,
    overflow: 'hidden',
  },
  pill: { borderRadius: 18, paddingHorizontal: 11, paddingVertical: 5, alignSelf: 'center' },
})
export function Tap({
  children,
  onPress,
  label,
  style,
  disabled,
  selected,
}: {
  children: ReactNode
  onPress: () => void
  label: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  selected?: boolean
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={3}
      style={({ pressed }) => [
        { minHeight: 44, justifyContent: 'center' },
        style,
        pressed
          ? { opacity: 0.62, transform: [{ scale: 0.98 }] }
          : disabled
            ? { opacity: 0.5 }
            : null,
      ]}
    >
      {children}
    </Pressable>
  )
}
export function Button({
  title,
  onPress,
  tone = mint,
  mode = 'soft',
  disabled,
  icon,
}: {
  title: string
  onPress: () => void
  tone?: string
  mode?: 'solid' | 'soft' | 'ghost'
  disabled?: boolean
  icon?: ReactNode
}) {
  return (
    <Tap
      label={title}
      disabled={disabled}
      onPress={onPress}
      style={[
        s.button,
        {
          backgroundColor: mode === 'solid' ? tone : mode === 'soft' ? tone + '16' : '#ffffff08',
          borderColor: mode === 'solid' ? tone : mode === 'soft' ? tone + '38' : line,
        },
      ]}
    >
      {icon}
      <T size={13} bold color={mode === 'solid' ? '#06211e' : tone}>
        {title}
      </T>
    </Tap>
  )
}
export function Card({
  area,
  children,
  style,
}: {
  area: Area
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[s.card, style]}>
      <BlurView
        intensity={Platform.OS === 'ios' ? 28 : 18}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[tones[area] + '11', '#ffffff04', '#ffffff08']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  )
}
export function Columns({ left, right }: { left: ReactNode; right: ReactNode }) {
  const wide = useWide()
  return (
    <View
      style={{
        flexDirection: wide ? 'row' : 'column',
        gap: 16,
        alignItems: wide ? 'flex-start' : 'stretch',
      }}
    >
      <View style={wide ? s.column : s.stack}>{left}</View>
      <View style={wide ? s.column : s.stack}>{right}</View>
    </View>
  )
}
export function Heading({
  area,
  title,
  action,
}: {
  area: Area
  title: string
  action?: ReactNode
}) {
  const { navigate } = usePlan()
  const Icon = icons[area]
  return (
    <View style={s.row}>
      <View style={[s.icon, { backgroundColor: tones[area] + '1f' }]}>
        <Icon size={21} color={tones[area]} />
      </View>
      <T bold size={20} style={s.fill}>
        {title}
      </T>
      {action ?? (
        <Tap
          label={'Open ' + area}
          onPress={() => navigate(area)}
          style={[
            s.icon,
            {
              backgroundColor: '#ffffff09',
              borderWidth: 1,
              borderColor: line,
              borderRadius: 25,
              width: 44,
            },
          ]}
        >
          <ArrowUpRight size={19} color={fg} />
        </Tap>
      )}
    </View>
  )
}
export function CheckMark({
  done,
  tone,
  label,
  press,
}: {
  done: boolean
  tone: string
  label: string
  press: () => void
}) {
  return (
    <Tap
      label={(done ? 'Reopen ' : 'Complete ') + label}
      onPress={press}
      selected={done}
      style={{ width: 44, alignItems: 'center', marginHorizontal: -7 }}
    >
      <View
        style={{
          width: 23,
          height: 23,
          borderRadius: 15,
          borderWidth: 1.5,
          borderColor: done ? tone : '#8d99aa',
          backgroundColor: done ? tone : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {done ? <Check color="#09131a" size={16} strokeWidth={3} /> : null}
      </View>
    </Tap>
  )
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6, flexGrow: 1, flexShrink: 1 }}>
      <T size={13} color={muted} bold>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        maxLength={100}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor="#8794a8"
        style={s.input}
        {...props}
      />
    </View>
  )
}
export function Choices<T extends string>({
  options,
  value,
  onChange,
  tone = mint,
  label,
}: {
  options: readonly T[]
  value: string
  onChange: (v: T) => void
  tone?: string
  label?: string
}) {
  return (
    <View style={{ gap: 5 }}>
      {label ? (
        <T size={13} bold color={muted}>
          {label}
        </T>
      ) : null}
      <View style={s.wrap}>
        {options.map((o) => (
          <Tap
            key={o}
            label={o}
            selected={value === o}
            onPress={() => onChange(o)}
            style={[
              s.button,
              {
                paddingHorizontal: 12,
                borderColor: value === o ? tone + '55' : line,
                backgroundColor: value === o ? tone + '21' : '#ffffff05',
              },
            ]}
          >
            <T size={13} bold color={value === o ? tone : muted}>
              {o}
            </T>
          </Tap>
        ))}
      </View>
    </View>
  )
}
export function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[s.pill, { backgroundColor: color + '17' }]}>
      <T bold size={12} color={color}>
        {text}
      </T>
    </View>
  )
}
export function Remove({ onRemove }: { onRemove: () => void }) {
  const [confirm, set] = useState(false)
  return confirm ? (
    <View style={s.wrap}>
      <Button title="Confirm delete" tone={red} onPress={onRemove} />
      <Button title="Cancel" onPress={() => set(false)} />
    </View>
  ) : (
    <Button
      tone={red}
      title="Delete"
      icon={<Trash2 size={15} color={red} />}
      onPress={() => set(true)}
    />
  )
}
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const { close } = usePlan(),
    wide = useWide()
  const reduced = useReduced()
  return (
    <Modal
      transparent
      animationType={reduced ? 'none' : 'fade'}
      visible
      onRequestClose={close}
      statusBarTranslucent
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: '#04080dd9' }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, alignItems: 'center', justifyContent: wide ? 'center' : 'flex-end' }}
        >
          <View style={[s.panel, wide ? { borderRadius: 30 } : null]}>
            <View style={[s.row, { paddingHorizontal: 20, paddingVertical: 12 }]}>
              <T style={s.fill} size={21} bold>
                {title}
              </T>
              <Tap
                label="Close"
                onPress={close}
                style={[s.icon, { backgroundColor: '#ffffff0c', width: 44, borderRadius: 26 }]}
              >
                <X color={muted} size={20} />
              </Tap>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 32, gap: 15 }}
            >
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
function useReduced() {
  const [reduce, set] = useState(true)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set)
    return () => sub.remove()
  }, [])
  return reduce
}
export function Reveal({ children }: { children: ReactNode }) {
  const reduce = useReduced()
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (reduce) return
    opacity.setValue(0.65)
    const anim = Animated.timing(opacity, {
      toValue: 1,
      duration: 160,
      useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [reduce, opacity])
  return <Animated.View style={{ opacity, gap: 16 }}>{children}</Animated.View>
}
const sanitize = (xml: string) =>
  xml.replace(/(aria-hidden|class)="[^"]*"/g, '').replaceAll('_r_', 'r')
export function Art({ move, size = 132 }: { move: Exercise; size?: number }) {
  const index = /^e\d+$/.test(move.id) ? Number(move.id.slice(1)) : -1
  return (
    <SvgXml
      xml={sanitize(original.originals[index] ?? svg(move))}
      width={size}
      height={size * 0.66}
    />
  )
}
export function BodyArt() {
  return <SvgXml xml={sanitize(original.anatomy)} width={191} height={191} />
}
export function Glass({ fraction }: { fraction: number }) {
  const y = 133 - 108 * Math.min(1, fraction)
  return (
    <SvgXml
      xml={sanitize(original.water)
        .replace(/style="transform: translateY[^"]*"/, 'transform="translate(0 ' + y + ')"')
        .replace('<g opacity="1"', '<g opacity="' + (fraction > 0 ? 1 : 0) + '"')}
      width={109}
      height={129}
    />
  )
}
