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
  documents: {
    section: "מסמכים",
    hint: "קישורים למסמכים של הפריט (חוזה, מצגת, תיקייה משותפת). הקובץ עצמו נשאר איפה שהוא.",
    empty: "עוד לא נוספו מסמכים.",
    add: "הוספת מסמך",
    titleLabel: "שם המסמך",
    urlLabel: "קישור (מתחיל ב־https://)",
    noteLabel: "הערה (לא חובה)",
    visibilityLabel: "מי רואה",
    visibility: { all: "כל משתתפי הפריט", editors: "רק הבעלים והעורכים" },
    editorsOnly: "רק לעורכים",
    save: "שמירה",
    remove: "מחיקה",
    removeLabel: (title: string) => `מחיקה: ${title}`,
    open: (title: string) => `פתיחת המסמך: ${title}`,
    openText: "פתיחה",
    errors: {
      title: "כתוב שם למסמך.",
      url: "הכנס קישור תקין שמתחיל ב־https://",
      unavailable: "תיקיית המסמכים תהיה זמינה בקרוב.",
    },
  },
  reports: {
    personalLink: "הדוח האישי",
    personalLabel: (who: string) => `הדוח האישי של ${who}`,
    personalTitle: (who: string) => `הדוח האישי של ${who}`,
    personalHint: "רק מה שהמשתתף הזה השלים, עשה ועוד פתוח אצלו בפריט.",
    everyone: "חזרה לדוח של כולם",
  },
  assistant: {
    title: "עוזר AI",
    subtitle:
      "כתוב מה בראש שלך, והעוזר יציע רעיונות ומשימות, ואפשר גם לבקש לסמן, לשנות שם או למחוק משימה קיימת. שום דבר לא קורה לפני שתאשר.",
    nav: "עוזר AI",
    textLabel: "מה תרצה לסדר?",
    placeholder:
      "למשל: אני רוצה לפתוח חנות קטנה לעוגות. צריך לבדוק מחירי חומרי גלם ולדבר עם 3 לקוחות עד סוף החודש",
    ask: "הצע לי",
    asking: "העוזר חושב…",
    quota: (left: number, limit: number) => `נותרו ${left} בקשות מתוך ${limit} החודש.`,
    proposalsTitle: "ההצעות",
    proposalsEmpty: "אחרי שתבקש, ההצעות יופיעו כאן, ותוכל לאשר כל אחת.",
    proposalsHint:
      "סמן מה לצרף, ערוך אם צריך, ואשר. כל מה שלא מסומן לא יבוצע. מחיקה אף פעם לא מסומנת מראש.",
    kinds: {
      idea: "רעיון חדש",
      task: "משימה חדשה",
      complete: "סימון משימה קיימת כהושלמה",
      rename: "שינוי שם של משימה קיימת",
      delete: "מחיקת משימה קיימת",
    },
    renameLabel: (from: string, to: string) => `„${from}” יהפוך ל„${to}”`,
    deleteWarning: (n: number) =>
      n === 1
        ? "שים לב: סימנת מחיקה של משימה אחת. מחיקה אי אפשר לבטל."
        : `שים לב: סימנת מחיקה של ${n} משימות. מחיקה אי אפשר לבטל.`,
    deleteConfirm: "אני מבין שהמשימות שסימנתי יימחקו לצמיתות",
    include: (what: string) => `צירוף: ${what}`,
    itemLabel: (what: string) => `הפריט של: ${what}`,
    general: "כללי (אישי)",
    approve: (n: number) => (n === 1 ? "אישור וביצוע של הצעה אחת" : `אישור וביצוע של ${n} הצעות`),
    nothingSelected: "לא סימנת כלום",
    working: "מוסיף…",
    done: (created: number, failed: number) =>
      failed
        ? `בוצעו ${created}, ו־${failed} לא הצליחו.`
        : created === 1
          ? "בוצעה הצעה אחת."
          : `בוצעו ${created} הצעות.`,
    openItems: "לפריטים שלי",
    notConfigured: "העוזר עוד לא הופעל. הוא יהיה זמין אחרי שמגדירים לו מפתח.",
    errors: {
      notConfigured: "העוזר עוד לא הופעל.",
      empty: "כתוב קודם משהו.",
      quota: "נגמרה המכסה החודשית של העוזר. היא מתחדשת בתחילת החודש, ואפשר לשדרג בעמוד המנוי.",
      unavailable: "העוזר לא זמין כרגע. נסה שוב בעוד רגע.",
      failed: "העוזר לא הצליח הפעם. נסה שוב בעוד רגע.",
      nothing: "לא הצלחתי להפיק הצעות מהטקסט. נסה לכתוב אותו אחרת.",
    },
  },
} as const;
