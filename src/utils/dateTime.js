export const WEEKDAYS = [
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
  { value: 0, short: 'Sun', label: 'Sunday' },
];

export function getWeekdayLabel(dayValue) {
  return WEEKDAYS.find((d) => d.value === dayValue)?.short || '';
}

export function formatWeekdaysSummary(weekdays = []) {
  if (!Array.isArray(weekdays) || weekdays.length === 0) return 'No days selected';
  if (weekdays.length === 7) return 'Daily';
  const sorted = [...weekdays].sort();
  if (sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.join(',') === '0,6') return 'Weekends';
  return WEEKDAYS.filter((d) => weekdays.includes(d.value))
    .map((d) => d.short)
    .join(', ');
}

export function formatTimeLabel(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [rawH, rawM] = hhmm.split(':').map(Number);
  if (!Number.isFinite(rawH) || !Number.isFinite(rawM)) return hhmm;
  const suffix = rawH >= 12 ? 'PM' : 'AM';
  const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
  return `${h12}:${String(rawM).padStart(2, '0')} ${suffix}`;
}

export function timeToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekDays(referenceDate = new Date()) {
  const day = referenceDate.getDay(); // 0 Sun..6 Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(referenceDate);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(referenceDate.getDate() + diffToMonday);

  return WEEKDAYS.map((wd, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return {
      ...wd,
      date: d,
      dateKey: getLocalDateKey(d),
      dayNumber: d.getDate(),
      isToday: getLocalDateKey(d) === getLocalDateKey(referenceDate),
    };
  });
}

export function isScheduleActiveOnDate(schedule, date = new Date()) {
  if (!schedule || !schedule.active) return false;
  const weekdays = Array.isArray(schedule.weekdays) ? schedule.weekdays : [];
  if (!weekdays.includes(date.getDay())) return false;
  if (schedule.completionDate) {
    const todayKey = getLocalDateKey(date);
    if (todayKey > schedule.completionDate) return false;
  }
  return true;
}
