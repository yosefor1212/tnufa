/** Stage 4: feedback and bug reports. Addressed to one person, singular. */
export const heFeedback = {
  section: "משוב ודיווח על תקלה",
  intro:
    "מצאת תקלה, יש לך רעיון או שאלה? כתוב לי כאן. ההודעה מגיעה ליוצר של תנופה ולא מוצגת לאף אחד אחר.",
  kindLabel: "על מה ההודעה",
  kinds: { bug: "תקלה", idea: "רעיון לשיפור", question: "שאלה" },
  messageLabel: "ההודעה",
  placeholder: "מה קרה? באיזה מסך? מה ציפית שיקרה?",
  send: "שליחה",
  sending: "שולח…",
  sent: "תודה! ההודעה נשלחה.",
  errors: {
    empty: "כתוב קודם את ההודעה.",
    limit: "לא הצלחתי לשלוח. אפשר לשלוח עד 20 הודעות ביום, נסה שוב מאוחר יותר.",
    unavailable: "ערוץ המשוב יהיה זמין בקרוב.",
  },
} as const;
