import { durationText, minutesText, timesText } from "./plural";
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
    minutes: (n: number) => durationText(n),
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
      `בעוד ${minutesText(minutes)} (${time}) · ${item}`,
    pushMorning: (item: string) => `היום · ${item}`,
    pushMorningAt: (time: string, item: string) => `היום בשעה ${time} · ${item}`,
  },
  calendar: {
    add: "הוספה ליומן",
    addLabel: (task: string) => `הוספה ליומן: "${task}"`,
    fileName: (task: string) => `${task.slice(0, 40)}.ics`,
    noDay: "כדי להוסיף ליומן צריך יום לביצוע או תאריך יעד.",
  },
  workHours: {
    section: "שעות עבודה",
    intro: '"סדר לי את היום" משבץ משימות בתוך השעות האלה.',
    start: "שעת התחלה",
    end: "שעת סיום",
    invalidTime: (label: string) => `בשדה "${label}" צריך שעה, למשל 09:00.`,
    endAfterStart: "שעת הסיום צריכה להיות אחרי שעת ההתחלה.",
  },
  planner: {
    open: "סדר לי את היום",
    title: "סדר לי את היום",
    intro: (start: string, end: string) =>
      `סידרתי את המשימות בין ${start} ל־${end}: דחופות בבוקר, קצרות ברצף, כלליות בסוף. אפשר להזיז או להוריד.`,
    timeline: "התכנון של היום",
    fixed: "שעה קבועה",
    moveUp: (title: string) => `למעלה: ${title}`,
    moveDown: (title: string) => `למטה: ${title}`,
    remove: (title: string) => `הורדה מהתכנון: ${title}`,
    upShort: "למעלה",
    downShort: "למטה",
    removeShort: "הורדה",
    restore: (title: string) => `החזרה לתכנון: ${title}`,
    removedTitle: "הורדת מהתכנון",
    overflowTitle: "לא נכנס בשעות העבודה",
    overflowHint: "אפשר להוריד משימה אחרת, או לשנות את שעות העבודה בהגדרות.",
    addTitle: "להוסיף ליום",
    addLabel: "משימה להוספה",
    addButton: "הוספה לתכנון",
    remind10: "תזכורת 10 דק' לפני כל משימה",
    save: "יאללה, זה היום שלי",
    saving: "שומר…",
    empty: "אין עדיין משימות לסדר. אפשר להוסיף משימה מהרשימה למטה.",
    nothingLeft: "אין משימות להוסיף.",
    noRoom: "אין יותר זמן היום בשעות העבודה. אפשר לשנות אותן בהגדרות.",
    workHoursLink: "שעות העבודה בהגדרות",
    invalid: "משהו בתכנון לא תקין. כדאי לרענן את העמוד ולנסות שוב.",
    saved: (count: number) =>
      count === 1 ? "משימה אחת שובצה להיום" : `${count} משימות שובצו להיום`,
    back: "חזרה להיום",
  },
  sheet: {
    title: "משימה חדשה",
    open: "הוספה",
  },
  recurrence: {
    legend: "חזרה",
    none: "לא חוזרת",
    freq: { daily: "יומי", weekly: "שבועי", monthly: "חודשי", yearly: "שנתי" } as Record<
      string,
      string
    >,
    every: "כל כמה",
    unit: { daily: "ימים", weekly: "שבועות", monthly: "חודשים", yearly: "שנים" } as Record<
      string,
      string
    >,
    days: "באילו ימים",
    dayShort: ["א", "ב", "ג", "ד", "ה", "ו", "ש"] as readonly string[],
    monthDay: "באיזה יום בחודש",
    times: "כמה פעמים ביום: שעות (לא חובה)",
    timesHint: "למשל 08:00, 14:00, 20:00. ריק = פעם ביום, בשעה של המשימה.",
    /** 17ז: the hour picker (chips with ✕). */
    hoursLegend: "שעות (לא חובה)",
    hoursHint: "בלי שעה: פעם ביום, בשעה של המשימה. כמה שעות: פעם בכל שעה.",
    addHour: "+ הוספת שעה",
    newHour: "שעה חדשה",
    addThisHour: "הוספה",
    removeHour: (time: string) => `${time}: הסרת השעה`,
    hourExists: "השעה הזאת כבר ברשימה.",
    startsToday: "בלי יום ביצוע, החזרה מתחילה היום.",
    scopeLegend: "לשנות את",
    scopeThis: "רק הפעם",
    scopeFollowing: "זו וכל הבאות",
    stop: "להפסיק את החזרה",
    paused: "השהיית הסדרה",
    pausedHint: "כשמסמנים את המשימה כבוצעה לא ייווצר מופע הבא, עד שמבטלים את ההשהיה.",
    until: "סיום הסדרה בתאריך (לא חובה)",
    untilHint: "אחרי התאריך הזה לא ייווצרו מופעים חדשים.",
    each: "מופע לכל יום או שבוע, גם אם הקודם לא בוצע",
    eachHint: "מופע שלא בוצע נשאר פתוח וסופר כ״לא בוצע״, ובכל יום מתווסף מופע חדש.",
    pausedBadge: "מושהית",
    endsBadge: (date: string) => `עד ${date}`,
    statsTitle: "ביצוע הסדרה",
    stats: (p: {
      done: number;
      due: number;
      percent: number | null;
      notDone: number;
      postponed: number;
    }) =>
      p.percent === null
        ? "עוד אין מופעים שעבר זמנם."
        : `בוצעו ${p.done} מתוך ${p.due} (${p.percent}%) · לא בוצעו ${p.notDone} · נדחו ${p.postponed}`,
    badge: "חוזרת",
    notReady: "משימות חוזרות יהיו זמינות בקרוב.",
    errors: {
      every: "כל כמה: מספר שלם בין 1 ל־365.",
      monthDay: "יום בחודש: מספר שלם בין 1 ל־31.",
      times: "השעות לא ברורות. כתבו שעות בפורמט 08:00, מופרדות בפסיק.",
      days: "בחרו לפחות יום אחד בשבוע.",
      until: "תאריך הסיום חייב להיות תאריך תקין, לא לפני היום הראשון.",
    },
    /** "כל יום", "כל 3 ימים", "כל שבוע בימים א, ג", "כל חודש ב־15", "כל שנה ב־15.12", "· 3 פעמים ביום" */
    label: (p: {
      freq: string;
      every: number;
      weekdays: number[];
      monthDay: number;
      yearDate: string;
      times: string[];
      perDay?: number;
      perWeek?: number;
    }) => {
      if (p.perWeek) return p.perWeek === 1 ? "פעם בשבוע" : `${timesText(p.perWeek)} בשבוע`;
      const one = {
        daily: "כל יום",
        weekly: "כל שבוע",
        monthly: "כל חודש",
        yearly: "כל שנה",
      } as Record<string, string>;
      const two = {
        daily: "כל יומיים",
        weekly: "כל שבועיים",
        monthly: "כל חודשיים",
        yearly: "כל שנתיים",
      } as Record<string, string>;
      const many = { daily: "ימים", weekly: "שבועות", monthly: "חודשים", yearly: "שנים" } as Record<
        string,
        string
      >;
      let text =
        p.every === 1 ? one[p.freq] : p.every === 2 ? two[p.freq] : `כל ${p.every} ${many[p.freq]}`;
      const days = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
      if (p.freq === "weekly") text += ` בימים ${p.weekdays.map((d) => days[d]).join(", ")}`;
      if (p.freq === "monthly") text += ` ב־${p.monthDay} בחודש`;
      if (p.freq === "yearly") {
        const [m, d] = p.yearDate.split("-");
        text += ` ב־${Number(d)}.${Number(m)}`;
      }
      const perDay = Math.max(p.times.length, p.perDay ?? 1);
      if (perDay > 1) text += ` · ${timesText(perDay)} ביום`;
      return text;
    },
  },
  kind: {
    legend: "סוג",
    task: "משימה",
    meeting: "פגישה",
    reminder: "תזכורת",
    /** shown with the word, never alone */
    symbol: { task: "", meeting: "👥", reminder: "🔔" } as Record<string, string>,
  },
  checklist: {
    legend: "תת־משימות",
    /** "2/5" plus the words for screen readers */
    count: (done: number, total: number) => `${done}/${total}`,
    countLabel: (done: number, total: number) => `${done} מתוך ${total} תת־משימות הושלמו`,
    summary: (done: number, total: number) =>
      total ? `תת־משימות (${done}/${total})` : "תת־משימות",
    addLabel: (task: string) => `תת־משימה חדשה ב"${task}"`,
    add: "הוספה",
    addButtonLabel: (task: string) => `הוספה: תת־משימה ב"${task}"`,
    placeholder: "תת־משימה חדשה",
    remove: "הסרה",
    removeLabel: (title: string) => `הסרה: "${title}"`,
    full: "אפשר עד 50 תת־משימות במשימה אחת.",
    notReady: "תת־משימות יהיו זמינות בקרוב.",
    errors: {
      title: "כתבו את התת־משימה (עד 200 תווים).",
    },
  },
};
