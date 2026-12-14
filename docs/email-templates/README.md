# תבניות מייל בעברית ל־Supabase

מדביקים ב־Supabase → Authentication → Emails → Templates. בכל תבנית: נושא (Subject) ותוכן (Message body, HTML).

| תבנית ב־Supabase | נושא                      | קובץ                  |
| ---------------- | ------------------------- | --------------------- |
| Confirm sign up  | אישור ההרשמה לתנופה       | `confirm-signup.html` |
| Reset password   | איפוס הסיסמה בתנופה       | `reset-password.html` |
| Change email     | אישור כתובת האימייל החדשה | `change-email.html`   |
| Magic link       | קישור כניסה לתנופה        | `magic-link.html`     |

התבניות משתמשות ב־`{{ .ConfirmationURL }}`, שמתאים לזרימת ההתחברות של האפליקציה (`/auth/callback`).
