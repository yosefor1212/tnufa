/** Stage 3 (extended feasibility check first). Addressed to one person, singular. */
export const heStage3 = {
  basis: {
    legend: "על מה התשובה מבוססת?",
    verified: "נתון מאומת",
    assumption: "השערה",
    verifiedHint: "בדקתי, מדדתי או שמעתי את זה מלקוחות אמיתיים.",
    assumptionHint: "זו הערכה שלי, עוד לא בדקתי.",
    noteLabel: "הסבר קצר (לא חובה)",
    notePlaceholder: "למשל: דיברתי עם 5 לקוחות אפשריים",
    why: "למה שואלים?",
    summary: (verified: number, answered: number) =>
      verified === 0
        ? `כל ${answered === 1 ? "התשובה" : `${answered} התשובות`} הן השערות. כדאי לבדוק את החשובות שבהן מול אנשים אמיתיים.`
        : `${verified} מתוך ${answered} תשובות מבוססות על נתון מאומת, והשאר השערות.`,
    disclaimer:
      "הציון משקף את ההערכות שלך ואינו תחזית. גם ציון גבוה לא מבטיח הצלחה, וציון נמוך לא קובע שלא תצליח.",
    explanationsTitle: "ההסברים שלך",
    badgeLabel: (label: string, basis: string) => `${label}: ${basis}`,
    why_: {
      need: "בלי בעיה אמיתית אין למי למכור. זה הבסיס של כל השאר.",
      payer: "יש הבדל בין מי שמתלהב לבין מי שמוכן לשלם.",
      cost: "עסק טוב צריך דרך סבירה להגיע ללקוחות, לא רק מוצר טוב.",
      profit: "מה שנשאר אחרי ההוצאות הוא מה שמחזיק את העסק לאורך זמן.",
      edge: "אם אין הבדל ברור, הלקוח יבחר לפי מחיר או הרגל.",
      scale: "זה קובע אם הצמיחה תקל עליך או תכביד עליך.",
      independence: "זה קובע כמה זמן העסק יחייב אותך באופן אישי.",
    },
  },
  finance: {
    section: "כספים",
    hint: "הכנסות והוצאות של הפריט. רק מי שמורשה לערוך את הפריט רואה את זה.",
    empty: "עוד לא נרשמו הכנסות או הוצאות.",
    income: "הכנסות",
    expense: "הוצאות",
    balance: "יתרה",
    kind: "סוג",
    amount: "סכום בש״ח",
    date: "תאריך",
    category: "קטגוריה (לא חובה)",
    note: "הערה (לא חובה)",
    add: "הוספת הכנסה או הוצאה",
    save: "שמירה",
    remove: "מחיקה",
    removeLabel: (what: string) => `מחיקה: ${what}`,
    months: "לפי חודש",
    entries: "התנועות האחרונות",
    shown: (n: number) => `מוצגות ${n} התנועות האחרונות, הסיכומים כוללים הכול.`,
    sum: (n: string) => `${n} ₪`,
    errors: {
      amount: "הכנס סכום חיובי, עד שתי ספרות אחרי הנקודה.",
      date: "בחר תאריך תקין.",
      unavailable: "המעקב הכספי יהיה זמין בקרוב.",
    },
  },
} as const;
