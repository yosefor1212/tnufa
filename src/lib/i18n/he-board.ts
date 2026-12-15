/** 13ב: the stage board (columns by stage). */
export const heBoard = {
  title: "לוח שלבים",
  link: "לוח שלבים",
  listLink: "תצוגת רשימה",
  intro:
    'כל עמודה היא שלב. אפשר לגרור כרטיס לעמודה אחרת, או ללחוץ על שם השלב בכרטיס ("← בבדיקה") כדי להעביר אותו.',
  columnLabel: (stage: string, count: number) =>
    `${stage}: ${count === 1 ? "פריט אחד" : `${count} פריטים`}`,
  empty: "אין כאן פריטים.",
  moveTo: (stage: string, name: string) => `${stage}: העברת "${name}" לשלב הזה`,
  moved: (name: string, stage: string) => `"${name}" הועבר לשלב "${stage}".`,
  viewOnly: "צפייה בלבד",
  noItemsTitle: "הלוח עוד ריק",
  noItems: "כל רעיון ועסק יופיע כאן בעמודה של השלב שלו, ותוכלו לגרור אותו קדימה.",
  noItemsAction: "הוספת רעיון ראשון",
} as const;
