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
  },
  sheet: {
    title: "משימה חדשה",
    open: "הוספה",
  },
};
