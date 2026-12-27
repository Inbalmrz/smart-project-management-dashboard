# Smart Project Management Dashboard

מערכת חכמה לניהול פרויקטים: תמונת מצב מול הגאנט העדכני, משימות, אבני דרך, פגישות, סיכונים, שעות והמלצות.

**מצב נוכחי:** התכנון אושר, ויש הדגמה של המסך עם בדיקות. המערכת המלאה עדיין לא נבנתה.

| שלב | תוצר | מצב |
|---|---|---|
| Design | [spec.md](spec.md) – מה בונים, למי, ואיך יודעים שזה עובד | מאושר |
| Place | [architecture.md](architecture.md) – הרכיבים, הנתונים והיכן כל חלק ירוץ | מאושר |
| Manage | [practice.md](practice.md), `CLAUDE.md`, [Backlog](backlog.md) ו[לוח משימות](https://github.com/users/Inbalmrz/projects/1) | בתהליך |
| Test & Evaluation | [tests/](tests/), [evals/](evals/) | להדגמה בלבד |

## בדיקות ו-Evals

דורש Node.js 22 ומעלה, ללא התקנת ספריות:

```
node --test
node evals/grader.js
```

הבדיקות וה-Evals מכסים את ההדגמה בלבד. שני תרחישי התמלול מסומנים "דילוג", כי קריאת תמלולים עדיין לא נבנתה. התוצאות נשמרות ב-[evals/history.csv](evals/history.csv), ובדיקה אוטומטית רצה על כל Pull Request.

## הדגמה

**[פתיחת הדשבורד](https://inbalmrz.github.io/smart-project-management-dashboard/)** (קוד: [demo/index.html](demo/index.html))

זו הדגמה של המסך בלבד: ללא שרת, כניסה, הרשאות או חיבורים, ועם נתונים סינתטיים. השינויים נשמרים בדפדפן שלך בלבד.

מלבד ההדגמה ב-GitHub Pages, Deployment אינו חלק מהפרויקט בשלב זה.

כל הנתונים ב-Repo הם סינתטיים. נתוני לקוחות, תמלולים, מפתחות וסיסמאות אינם נשמרים כאן.
