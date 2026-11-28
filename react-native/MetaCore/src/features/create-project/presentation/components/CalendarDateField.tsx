import { useTheme } from '@/theme/useTheme';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isoDayNumber } from '../../domain/utils/CalendarUtils';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const WEEK_DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

type Props = {
  label: string;
  value: string | null;
  minDate: string;
  maxDate?: string;
  disabled?: boolean;
  onChange: (iso: string) => void;
};

type CalendarView = 'days' | 'months' | 'years';

function iso(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function displayDate(value: string | null) {
  return value ? value.split('-').reverse().join(' / ') : 'dd  /  mm  /  aaaa';
}

export function CalendarDateField({
  label, value, minDate, maxDate = '2035-12-31', disabled = false, onChange,
}: Props) {
  const theme = useTheme();
  const initial = value ?? minDate;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<CalendarView>('days');
  const [year, setYear] = useState(Number(initial.slice(0, 4)));
  const [month, setMonth] = useState(Number(initial.slice(5, 7)) - 1);

  const minYear = Number(minDate.slice(0, 4));
  const maxYear = Number(maxDate.slice(0, 4));
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);

  const days = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const last = new Date(year, month + 1, 0).getDate();

    return Array.from({ length: first + last }, (_, i) =>
      i < first ? null : i - first + 1
    );
  }, [year, month]);

  const close = () => setOpen(false);

  function isSelectable(date: string) {
    return isoDayNumber(date) >= isoDayNumber(minDate)
      && isoDayNumber(date) <= isoDayNumber(maxDate);
  }

  function show() {
    if (disabled) return;
    const date = value ?? minDate;
    setYear(Number(date.slice(0, 4)));
    setMonth(Number(date.slice(5, 7)) - 1);
    setView('days');
    setOpen(true);
  }

  function moveMonth(delta: number) {
    const next = new Date(year, month + delta, 1);
    const nextYear = next.getFullYear();

    if (nextYear < minYear || nextYear > maxYear) return;

    setYear(nextYear);
    setMonth(next.getMonth());
  }

  function choose(day: number) {
    const date = iso(year, month, day);
    if (!isSelectable(date)) return;
    onChange(date);
    close();
  }

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>

      <Pressable disabled={disabled} onPress={show}
        accessibilityRole="button"
        accessibilityLabel={`Elegir ${label.toLowerCase()}`}
        style={[styles.trigger, {
          backgroundColor: theme.card, borderColor: theme.border,
          opacity: disabled ? 0.45 : 1,
        }]}>
        <SymbolView
          name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
          size={20} tintColor={theme.primary}
        />
        <Text style={{ flex: 1, fontSize: 14, color: value ? theme.text : theme.textSecondary }}>
          {displayDate(value)}
        </Text>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
          size={19} tintColor={theme.icon}
        />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Cerrar calendario" />

          <SafeAreaView edges={['bottom']}
            style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>

            <View style={styles.titleRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.title, { color: theme.text }]}>{label}</Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                  Selecciona una fecha del calendario
                </Text>
              </View>
              <Pressable onPress={close} accessibilityLabel="Cerrar calendario">
                <SymbolView name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                  size={24} tintColor={theme.icon} />
              </Pressable>
            </View>

            <View style={[styles.calendar, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.monthHeader}>
                <Pressable onPress={() => moveMonth(-1)} style={styles.arrow} accessibilityLabel="Mes anterior">
                  <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                    size={22} tintColor={theme.primary} />
                </Pressable>

                <Pressable onPress={() => setView('months')} accessibilityLabel="Seleccionar mes"
                  style={[styles.monthSelector, { borderColor: theme.border }]}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{MONTHS[month]} ▾</Text>
                </Pressable>

                <Pressable onPress={() => setView('years')} accessibilityLabel="Seleccionar año"
                  style={[styles.yearSelector, { borderColor: theme.border }]}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{year} ▾</Text>
                </Pressable>

                <Pressable onPress={() => moveMonth(1)} style={styles.arrow} accessibilityLabel="Mes siguiente">
                  <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={22} tintColor={theme.primary} />
                </Pressable>
              </View>

              {view === 'days' ? (
                <>
                  <View style={styles.weekHeader}>
                    {WEEK_DAYS.map((day, i) => (
                      <Text key={i} style={[styles.weekText, { color: theme.textSecondary }]}>{day}</Text>
                    ))}
                  </View>

                  <View style={styles.dayGrid}>
                    {days.map((day, i) => {
                      if (!day) return <View key={`empty-${i}`} style={styles.dayCell} />;

                      const date = iso(year, month, day);
                      const selectable = isSelectable(date);
                      const selected = date === value;

                      return (
                        <View key={date} style={styles.dayCell}>
                          <Pressable disabled={!selectable} onPress={() => choose(day)}
                            accessibilityRole="button" accessibilityLabel={`Elegir día ${day}`}
                            style={[styles.dayButton, selected && { backgroundColor: theme.primary }]}>
                            <Text style={{
                              fontSize: 13, opacity: selectable ? 1 : 0.3,
                              color: selected ? theme.onPrimary : selectable ? theme.text : theme.textSecondary,
                              fontWeight: selected ? '700' : '400',
                            }}>{day}</Text>
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                </>
              ) : (
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.pickerGrid}>
                    {(view === 'months' ? MONTHS : years).map((item, i) => {
                      const selected = view === 'months' ? i === month : item === year;

                      return (
                        <Pressable key={item} onPress={() => {
                          if (view === 'months') setMonth(i);
                          else setYear(Number(item));
                          setView('days');
                        }} style={[styles.pickerItem, {
                          backgroundColor: selected ? theme.backgroundSelected : theme.cardTint,
                        }]}>
                          <Text style={{
                            color: selected ? theme.primary : theme.text,
                            fontWeight: '600', fontSize: view === 'months' ? 13 : 14,
                          }}>{item}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              )}
            </View>

            <Pressable onPress={close} style={[styles.done, { backgroundColor: theme.primary }]}>
              <Text style={{ color: theme.onPrimary, fontSize: 14, fontWeight: '700' }}>Cerrar</Text>
            </Pressable>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  trigger: { minHeight: 52, borderWidth: 1, borderRadius: 16, flexDirection: 'row',
    alignItems: 'center', gap: 12, paddingHorizontal: 15 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13,25,50,0.36)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 16, maxHeight: '88%' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 20, fontWeight: '700' },
  calendar: { borderWidth: 1, borderRadius: 22, padding: 12, gap: 12 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'space-between' },
  arrow: { width: 30, height: 40, justifyContent: 'center', alignItems: 'center' },
  monthSelector: { flex: 1, minHeight: 36, borderWidth: 1, borderRadius: 9,
    justifyContent: 'center', paddingHorizontal: 8 },
  yearSelector: { width: 84, minHeight: 36, borderWidth: 1, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center' },
  weekHeader: { flexDirection: 'row' },
  weekText: { width: '14.2857%', fontSize: 12, textAlign: 'center' },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 5 },
  dayCell: { width: '14.2857%', height: 40, justifyContent: 'center', alignItems: 'center' },
  dayButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pickerScroll: { maxHeight: 300 },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pickerItem: { minWidth: '30%', minHeight: 42, borderRadius: 12, padding: 10,
    alignItems: 'center', justifyContent: 'center' },
  done: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});