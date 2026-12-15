/** Stage 9 texts: task planning (urgency, day and time, duration), reminders, "plan my day". */
export const hePlanning = {
  urgency: {
    legend: "דחיפות",
    none: "בלי",
    urgent: "דחוף",
    medium: "בינוני",
    general: "כללי",
    /** The symbol always goes with the word: never color alone. */
    symbol: { urgent: "●", medium: "▲", general: "■" },
  },
  when: {
    legend: "מתי לבצע",
    none: "לא נקבע",
    today: "היום",
    tomorrow: "מחר",
    week: "השבוע",
    date: "תאריך",
    dateLabel: "יום לביצוע",
    timeLabel: "שעה (לא חובה)",
    clearTime: "בלי שעה",
  },
  duration: {
    legend: "כמה זמן זה ייקח",
    none: "לא ידוע",
    more: "יותר",
    moreLabel: "כמה זמן בערך",
    minutes: (n: number) =>
      n < 60
        ? `${n} דק'`
        : n === 60
          ? "שעה"
          : n === 90
            ? "שעה וחצי"
            : n === 120
              ? "שעתיים"
              : `${n / 60} שעות`,
  },
  moreOptions: "עוד אפשרויות",
  scheduled: (day: string) => `לביצוע: ${day}`,
  scheduledToday: "לביצוע היום",
  scheduledTomorrow: "לביצוע מחר",
  at: (time: string) => `בשעה ${time}`,
  plannedFor: (date: string) => `תוכנן ל־${date}`,
  errors: {
    invalidUrgency: "בחירת הדחיפות לא תקינה.",
    invalidDuration: "המשך לא תקין.",
    invalidTime: "השעה לא תקינה.",
    timeNeedsDay: "כדי לקבוע שעה צריך לבחור יום.",
    invalidRemind: "בחירת התזכורת לא תקינה.",
    remindNeedsDay: "כדי לקבל תזכורת צריך לבחור יום לביצוע.",
    remindNeedsTime: 'תזכורת בזמן או לפני צריכה שעה. אפשר לבחור "בבוקר" בלי שעה.',
  },
  remind: {
    toggle: "תזכיר לי בטלפון",
    legend: "מתי להזכיר",
    at: "בזמן",
    before10: "10 דק' לפני",
    before15: "15 דק' לפני",
    morning: "בבוקר",
    needsDay: "כדי לקבל תזכורת צריך לבחור יום לביצוע.",
    needsTime: '"בזמן" ו"לפני" צריכים שעה.',
    hint: "התזכורת מגיעה לטלפון שבו הפעלת התראות (בהגדרות), עד 5 דקות מהזמן.",
    settingsLink: "להגדרות ההתראות",
    on: (when: string) => `תזכורת: ${when}`,
    pushTitle: (task: string) => `תזכורת: ${task}`,
    pushNow: (item: string) => `הגיע הזמן · ${item}`,
    pushBefore: (minutes: number, time: string, item: string) =>
      `בעוד ${minutes} דקות (${time}) · ${item}`,
    pushMorning: (item: string) => `היום · ${item}`,
    pushMorningAt: (time: string, item: string) => `היום בשעה ${time} · ${item}`,
  },
  calendar: {
    add: "הוספה ליומן",
    addLabel: (task: string) => `הוספה ליומן: "${task}"`,
    fileName: (task: string) => `${task.slice(0, 40)}.ics`,
    noDay: "כדי להוסיף ליומן צריך יום לביצוע או תאריך יעד.",
  },
  sheet: {
    title: "משימה חדשה",
    open: "הוספה",
  },
};
