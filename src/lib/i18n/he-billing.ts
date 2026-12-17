import { activeItemsText } from "./plural";
/** Stage 10 texts: plans, the free month and marketing consent, pricing and subscription. */
export const heBilling = {
  consent: {
    /** The exact wording shown at signup. Changing it means a new CONSENT_VERSION (lib/billing/consent.ts). */
    wording:
      "אני מסכים/ה לקבל מתנופה עדכונים ופרסומות במייל, בוואטסאפ וב-SMS, ומקבל/ת חודש מלא חינם. אפשר להסיר בכל רגע.",
    phone: "טלפון נייד (לא חובה)",
    phoneHint: "לעדכונים בוואטסאפ וב-SMS. אפשר להשאיר ריק.",
    invalidPhone: "מספר הטלפון לא תקין. אפשר להשאיר ריק, או לכתוב רק ספרות, למשל 0501234567.",
    trialNote: "החודש החינמי מתחיל אחרי אישור המייל. בסופו חוזרים לתוכנית החינמית, בלי חיוב.",
  },
  marketing: {
    section: "עדכונים ופרסומות",
    intro:
      "אפשר לבחור באילו ערוצים לקבל עדכונים ופרסומות מתנופה. הסרה לא מבטלת חודש חינם שכבר קיבלת.",
    email: "במייל",
    whatsapp: "בוואטסאפ",
    sms: "ב-SMS",
    channelsLegend: "ערוצים",
    save: "שמירת העדפות",
    savedOk: "ההעדפות נשמרו.",
    needsPhone: "כדי לקבל בוואטסאפ או ב-SMS צריך מספר טלפון.",
    notReady: "האפשרות הזו תהיה זמינה בקרוב.",
    trialUntil: (date: string) => `חודש פרו חינם פעיל עד ${date}.`,
  },
  limits: {
    /** Gentle: nothing is locked, existing items stay as they are. */
    activeItems: (planName: string, max: number) =>
      `בתוכנית ${planName} אפשר עד ${max} פריטים פעילים בבת אחת, והפריט הזה נשאר כמו שהוא. כדי להפעיל אותו אפשר להשהות או לחנות פריט אחר, או לשדרג בעמוד "תוכניות ומחירים".`,
    members: (planName: string, max: number) =>
      max <= 1
        ? `שיתוף עם אנשים נוספים זמין בתוכנית המשפחתית. אפשר לראות אותה בעמוד "תוכניות ומחירים".`
        : `בתוכנית ${planName} אפשר עד ${max} אנשים בפריט (כולל ההזמנות שממתינות). לפרטים: "תוכניות ומחירים".`,
    upgradeLink: "לתוכניות ומחירים",
  },
  pricing: {
    title: "תוכניות ומחירים",
    intro: "מתחילים בחינם. משדרגים כשרוצים, ומבטלים מתי שרוצים.",
    periodLegend: "תקופת חיוב",
    monthly: "חודשי",
    yearly: "שנתי",
    perMonth: "לחודש",
    perYear: "לשנה",
    free: "חינם",
    yearlyPerMonth: (price: string) => `₪${price} לחודש בתשלום שנתי`,
    saving: (percent: number) => `חיסכון של ${percent}%`,
    vatNote: 'כל המחירים בשקלים וכוללים מע"מ.',
    soon: "בקרוב",
    founderHere: "את/ה במעמד מייסד: הכל כבר פתוח לך, בחינם",
    soonNote: "התשלום עוד לא פתוח. כשייפתח, נעדכן כאן.",
    current: "התוכנית שלך",
    trialNote: "מי שמאשר עדכונים בהרשמה ומאמת מייל מקבל חודש פרו מלא חינם.",
    features: {
      free: [
        "עד 2 פריטים פעילים בבת אחת",
        "רעיונות ועסקים ללא הגבלה בהמתנה ובארכיון",
        "משימות, היום, דוחות וסיכום שבועי",
      ],
      pro: ["כל מה שבחינם", "פריטים פעילים ללא הגבלה", "לאדם אחד"],
      family: ["כל מה שבפרו", "שיתוף פריטים ועבודה משותפת", "עד 5 אנשים"],
    } as Record<string, string[]>,
    backHome: "חזרה לתנופה",
    subscriptionLink: "המנוי שלי",
  },
  subscription: {
    title: "המנוי שלי",
    planLabel: "התוכנית שלך",
    statusTitle: "המצב שלי",
    founderHeadline: "מייסד/ת: הכל פתוח, בחינם",
    founder: "יש לך סטטוס מייסד/ת: כל האפשרויות פתוחות, בלי תשלום. תודה שהיית כאן מההתחלה!",
    trial: (date: string) => `חודש פרו חינם עד ${date}. אחרי זה חוזרים לתוכנית החינמית, בלי חיוב.`,
    billingOff: "התשלומים עוד לא פתוחים, ולכן אין כרגע מגבלות על אף תוכנית.",
    usageLegend: "שימוש",
    activeItems: (count: number, max: number | null) =>
      max === null ? `${activeItemsText(count)} (ללא הגבלה)` : `${count} מתוך ${max} פריטים פעילים`,
    members: (max: number) => (max <= 1 ? "בלי שיתוף עם אנשים נוספים" : `עד ${max} אנשים בפריט`),
    seePlans: "לתוכניות ומחירים",
    cancelSection: "ביטול מנוי",
    cancelNote:
      "כשהתשלום ייפתח, אפשר יהיה לבטל כאן בכל רגע, בלי לנמק. אחרי ביטול החשבון חוזר לחינם, וכל הנתונים נשארים.",
    paymentsSection: "תשלומים וחשבוניות",
    noPayments: "אין עדיין תשלומים.",
    paymentStatus: { succeeded: "שולם", failed: "נכשל", refunded: "הוחזר" } as Record<
      string,
      string
    >,
    invoice: "חשבונית",
    settingsLink: "המנוי שלי",
    settingsSection: "מנוי",
    settingsIntro: "התוכנית שלך, השימוש, תשלומים וביטול.",
  },
  unsubscribe: {
    title: "הסרה מרשימת התפוצה",
    channelName: { email: "מייל", whatsapp: "וואטסאפ", sms: "SMS" } as Record<string, string>,
    question: (channel: string) => `להפסיק לקבל עדכונים ופרסומות מתנופה ב${channel}?`,
    confirm: "כן, להסיר",
    done: "הוסרת. לא נשלח לך יותר עדכונים ופרסומות בערוץ הזה. חודש חינם שכבר קיבלת נשאר בתוקף.",
    invalid: "הקישור לא תקין או שכבר לא בתוקף. אפשר לשנות את ההעדפות בהגדרות.",
    settingsLink: "להגדרות",
    footer: "להסרה מעדכונים ופרסומות במייל:",
  },
  trialEmail: {
    subject: "החודש החינמי שלך בתנופה מסתיים בעוד 3 ימים",
    greeting: (name: string) => `שלום ${name},`,
    body: (date: string) =>
      `חודש הפרו החינמי שלך מסתיים ב-${date}. אחרי זה החשבון חוזר לתוכנית החינמית, בלי שום חיוב. כל הנתונים נשארים.`,
    cta: "לתוכניות ומחירים",
  },
};
