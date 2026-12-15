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
