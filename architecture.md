# architecture.md – Smart Project Management Dashboard

**סטטוס:** מאושר · **גרסה:** 0.6 · **תאריך:** 28.12.2026

המסמך מתאר איך בונים את מה שהוגדר ב-[spec.md](spec.md). כשהמערכת משתנה, המסמך משתנה באותו PR.

---

## 1. Components – רכיבים

```mermaid
flowchart LR
  UI["1 · Frontend<br/>HTML, CSS, JS<br/>עברית, RTL"]
  API["2 · Backend<br/>Node.js<br/>הרשאות, ולידציה, API"]
  DOM["כללים עסקיים<br/>התקדמות, איחורים,<br/>שעות, סיכונים"]
  INS["4 · רכיב AI<br/>InsightProvider"]
  DB[("3 · Database<br/>SQLite מקומי<br/>Postgres בעתיד")]
  CL["Claude API"]

  UI -- "JSON / HTTP" --> API
  API --> DOM
  API --> INS
  INS --> DOM
  API -- "node:sqlite" --> DB
  INS -. "עתידי" .-> CL
  TM["Microsoft Teams<br/>תמלולים, בכפוף ל-IT"] -. "קריאה בלבד" .-> IMP
  GD["Google Drive<br/>תמלולים, גאנט, מסמכים"] -- "קריאה בלבד" --> IMP["5 · סנכרון<br/>עבודת רקע"]
  IMP -- "תמלול ומסמכים" --> CL
  IMP --> API
```

| רכיב | תפקיד | מה הוא לא עושה |
|---|---|---|
| **Frontend** | מציג מסכים, אוסף קלט, קורא ל-API | לא מחשב מדדים ולא מחליט על הרשאות |
| **Backend** | מזהה משתמש, אוכף הרשאות, מאמת קלט, שומר ושולף | לא מכיל HTML |
| **כללים עסקיים** | פונקציות טהורות: נתונים ותאריך נכנסים, תוצאה יוצאת | לא ניגשים ל-DB, לשעון או לרשת |
| **Database** | מקור האמת היחיד | לא שומר ערכים מחושבים |
| **סנכרון** | בודק כל 5 דקות אם יש תמלול או קובץ חדש, ומעדכן את ה-Dashboard | לא כותב ל-Teams או ל-Drive, ולא משנה תאריכים ותקציב ללא אישור |
| **AI** | הופך ממצאים להמלצות מוסברות | לא כותב ל-DB ולא מחשב מספרים בעצמו |

העיקרון המרכזי: כל מדד מחושב במקום אחד. ה-Dashboard, מסך הפרויקטים, הדוח והתובנות משתמשים באותה פונקציה, ולכן אינם יכולים להציג מספרים סותרים. החריג היחיד הוא הסטטוס הכללי, שמותאם להרשאות של כל תפקיד.

### מבנה תיקיות

```text
├── spec.md  architecture.md  practice.md  CLAUDE.md  README.md
├── .env.example            שמות משתנים בלבד, ללא ערכים
├── src/
│   ├── app/
│   │   ├── main.js         הפעלת השרת
│   │   ├── server.js       הגשת הממשק ונתיבי ה-API
│   │   ├── config.js       קריאת משתני סביבה
│   │   ├── db.js  schemas.js
│   │   ├── permissions.js  מי רשאי לעשות מה
│   │   ├── domain/         gantt · progress · tasks · hours · retainer · risks · status
│   │   ├── sync/           teams · drive · extract · apply
│   │   ├── insights/       base · rules · claude (עתידי)
│   │   └── routers/        נתיב לכל ישות
│   ├── migrations/         קובצי SQL ממוספרים
│   └── web/                index.html · styles · רכיבים ומסכים
├── tests/                  unit · integration · e2e
├── evals/                  cases.yaml · grader.js · history.csv
├── data/                   נתונים סינתטיים וטעינה
├── private/                נתונים אמיתיים, מקומי בלבד, ב-.gitignore
└── .github/workflows/      ci.yml – בדיקות על כל PR, ללא Deployment
```

## 2. Flows – תהליכים

**טעינת Dashboard – בקשה רגילה**

1. הדפדפן מבקש `GET /api/projects/{id}/dashboard`.
2. השרת בודק הרשאה ושולף את נתוני הפרויקט.
3. הכללים העסקיים מחשבים מדדים לפי התאריך הנוכחי.
4. מוחזרת תשובה אחת לכל המסך, מסוננת לפי תפקיד המשתמש.

**דיווח שעות – בקשה רגילה**

1. `POST /api/projects/{id}/time-entries`.
2. ולידציה: משימה בפרויקט, תאריך לא עתידי, עד 24 שעות לעובד ליום.
3. שמירה בטרנזקציה אחת. בכישלון לא נשמר דבר.
4. הממשק טוען מחדש את הסיכום, והמדדים מתעדכנים.

**פגישה עם משימות המשך – בקשה רגילה**

הפגישה, ההחלטות והמשימות נשמרות בטרנזקציה אחת. משימת המשך היא שורה ב-`tasks` עם `meeting_id`.

**תמלול חדש אחרי פגישה – עבודת רקע**

1. כל 5 דקות המערכת בודקת אם נוסף תמלול בתיקיית התמלולים ב-Drive. אם Teams מחובר, נבדק גם הוא. מכאן התהליך זהה לשני המקורות.
2. התמלול משויך לפרויקט ונשלח ל-Claude לחילוץ מובנה.
3. המערכת מאמתת כל פריט מול התמלול ומזהה כפילויות.
4. פריטים בטוחים נכתבים מיד. תאריכים, תקציב וסגירות נכנסים כהצעה לאישור.
5. המדדים וההמלצות מחושבים מחדש. כל שינוי נרשם ב-`changes` עם הערך הקודם, ולכן ניתן לביטול.

**גאנט או מסמך חדש ב-Drive – עבודת רקע**

1. כל 5 דקות נבדקות התיקיות שנבחרו לפי תאריך עדכון.
2. גאנט חדש נשמר כגרסה, מושווה לקודם ונעשה הבסיס לסקירה.
3. מסמך אחר עובר חילוץ ואימות, כמו תמלול.

**תנאים לקליטת תמלולים:**

- מ-Drive: קובץ התמלול נשמר בתיקיית הפרויקט, כקובץ טקסט, VTT, Word או Google Docs.
- המחשב שמריץ את המערכת דלוק ומחובר לרשת. תמלול שנוסף כשהיה כבוי נקלט בהפעלה הבאה.

**תנאים נוספים לחיבור Teams, מחוץ לשליטת המערכת:**

- תמלול מופעל בפגישה. בלי תמלול אין עדכון אוטומטי.
- חשבון Microsoft ארגוני. חשבון פרטי אינו נתמך. ההרשאה הנדרשת היא `OnlineMeetingTranscript.Read.All` ([תיעוד Microsoft](https://learn.microsoft.com/en-us/graph/api/onlinemeeting-list-transcripts)).
- מנהל ה-IT מאשר את האפליקציה ואינו חוסם גישת Graph לתמלולים בהגדרות הארגון.

**תובנות – כללים ב-v1, עבודת רקע בעתיד**

ב-v1 התובנות מחושבות בזמן הבקשה. עם Claude הבקשה תחזיר את התוצאה האחרונה, והניתוח החדש ירוץ ברקע.

### נתיבי API עיקריים

| ישות | נתיבים |
|---|---|
| פרויקטים | `GET, POST /api/projects` · `GET, PATCH /api/projects/{id}` · `GET …/dashboard` |
| משימות | `GET, POST /api/projects/{id}/tasks` · `GET, PATCH, DELETE /api/tasks/{id}` |
| אבני דרך, פגישות, סיכונים, מסמכים, אנשי קשר | אותו מבנה |
| שעות | `GET, POST /api/projects/{id}/time-entries` · `GET …/hours-summary` · `PATCH, DELETE /api/time-entries/{id}` |
| לקוחות | `GET, POST /api/clients` · `PATCH /api/clients/{id}` · `GET, POST …/hour-plans` · `GET …/hours-summary` |
| עלויות | `GET, POST /api/projects/{id}/costs` |
| גאנט | `GET /api/projects/{id}/gantt` · `GET …/gantt/versions` |
| סנכרון | `GET /api/sync/status` · `POST /api/sync/run` · `GET /api/changes` · `POST /api/changes/{id}/approve`, `/reject` ו-`/undo` |
| תובנות | `GET /api/projects/{id}/insights` |
| משתמש נוכחי | `POST /api/login` · `POST /api/logout` · `GET /api/me` |
| בריאות | `GET /health` |

שגיאות: 422 לקלט לא תקין, 403 ללא הרשאה, 404 לרשומה שאינה קיימת. ההודעה למשתמש בעברית.

**הסתרת שעות ועלויות:** נתיבי שעות, לקוחות, עלויות וסנכרון פתוחים למנהל הפרויקט ולהנהלה. חבר צוות יכול רק לשלוח דיווח שעות. לקוח מקבל נתיב ייעודי, `GET /api/client-view/{id}`, שמחזיר רק את ארבעת הפריטים המותרים. בשאר הנתיבים השדות הרגישים אינם נשלחים כלל. ההסרה מתבצעת במקום אחד, `permissions.js`, ובדיקה אוטומטית עוברת על כל הנתיבים בכל תפקיד.

## 3. Storage – בסיס הנתונים

```mermaid
erDiagram
  CLIENT ||--o{ PROJECT : ""
  CLIENT ||--o{ HOUR_PLAN : "ריטיינר או תקציב"
  PROJECT ||--o{ COST_ITEM : ""
  PROJECT ||--o{ GANTT_VERSION : ""
  PROJECT ||--o{ SOURCE_LINK : "תיקייה או סדרת פגישות"
  SOURCE_ITEM ||--o{ CHANGE : "עדכונים"
  PERSON ||--o{ PROJECT : "מנהל"
  PROJECT ||--o{ PROJECT_MEMBER : ""
  PERSON ||--o{ PROJECT_MEMBER : ""
  PROJECT ||--o{ MILESTONE : ""
  PROJECT ||--o{ TASK : ""
  MILESTONE |o--o{ TASK : ""
  PERSON |o--o{ TASK : "אחראי"
  TASK ||--o{ TASK_DEPENDENCY : "תלויה ב"
  PROJECT ||--o{ MEETING : ""
  MEETING ||--o{ MEETING_PARTICIPANT : ""
  MEETING ||--o{ DECISION : ""
  MEETING |o--o{ TASK : "משימת המשך"
  PROJECT ||--o{ RISK : ""
  PERSON |o--o{ RISK : "אחראי"
  PROJECT ||--o{ TIME_ENTRY : ""
  TASK ||--o{ TIME_ENTRY : ""
  PERSON ||--o{ TIME_ENTRY : ""
  PROJECT ||--o{ DOCUMENT : ""
  MILESTONE |o--o{ DOCUMENT : ""
  TASK |o--o{ DOCUMENT : ""
  PROJECT ||--o{ CONTACT : ""
```

לכל טבלה מפתח `id` מספרי, מלבד טבלאות הקישור.

| טבלה | שדות עיקריים |
|---|---|
| `people` | name, email, role, client_id (ללקוח בלבד), password_hash |
| `clients` | name, notes |
| `hour_plans` | client_id, kind (retainer / budget), hours, valid_from, valid_to |
| `cost_items` | project_id, description, amount, currency, incurred_on, source_url |
| `gantt_versions` | project_id, source_item_id, version_date, content (פריטים ותאריכים), is_current |
| `source_links` | project_id, provider (teams / drive), external_id, kind |
| `source_items` | provider, external_id, external_version, url, status (new / processed / unassigned / failed) |
| `changes` | source_item_id, entity, record_id, field, old_value, new_value, source_location, status (applied / pending / approved / rejected / undone) |
| `ai_runs` | purpose, tokens_in, tokens_out, cost_usd, status, created_at |
| `projects` | code (ייחודי), name, client_id, billing_kind (retainer / budget), manager_id, phase, start_date, go_live_date, hours_budget (יכול להיות ריק), is_demo |
| `project_members` | project_id + person_id (מפתח משולב) |
| `milestones` | project_id, name, position, planned_date, completed_date, state |
| `tasks` | project_id, milestone_id, meeting_id, assignee_id, title, description, opened_on, due_date, status, priority, progress_pct, planned_hours, blocked_by_note |
| `task_dependencies` | task_id + depends_on_id (מפתח משולב) |
| `meetings` | project_id, title, held_on, topics, summary, shared_with_client |
| `meeting_participants` | meeting_id, person_id או contact_id |
| `decisions` | meeting_id, text, is_key |
| `risks` | project_id, owner_id, description, category, severity, probability, impact, action_plan, due_date, status |
| `time_entries` | project_id, task_id, person_id, worked_on, hours, note |
| `documents` | project_id, milestone_id, task_id, title, category, url, client_visible, owner_only, is_demo |
| `contacts` | project_id, name, job_title, organization, phone, email |

כללי שלמות:

- **שעות בפועל, איחור, אחוז התקדמות וסטטוס כללי אינם נשמרים.** הם מחושבים, ולכן אינם מתיישנים.
- סטטוס "הושלם" קובע 100% ביצוע. פתיחה מחדש מחייבת לציין אחוז.
- אין מוחקים משימה שיש לה דיווחי שעות.
- שעות וסכומים נשמרים כמספר עשרוני מדויק, לא כ-float.
- לכל לקוח תוכנית אחת מכל סוג בכל תאריך. שינוי מכסה יוצר שורה חדשה.
- הצירוף provider, external_id ו-external_version ייחודי, ולכן קליטה חוזרת אינה מכפילה.
- לכל פרויקט גאנט נוכחי אחד. גרסאות קודמות אינן נמחקות.
- ערכי סטטוס נשמרים באנגלית ומוצגים בעברית.

## 4. Model – רכיב ה-AI

```mermaid
flowchart LR
  D["נתוני הפרויקט"] --> F["זיהוי ממצאים<br/>כללים עסקיים"]
  F --> P{"AI_PROVIDER"}
  P -- "rules · v1" --> R["תבניות בעברית"]
  P -. "claude · עתידי" .-> C["Claude API"]
  R --> V["אימות ראיות"]
  C -.-> V
  V --> U["הצגה למשתמש"]
```

כל הספקים מחזירים אותו מבנה:

```json
{
  "kind": "task_overdue",
  "urgency": "high",
  "problem": "…",
  "reason": "…",
  "evidence": [
    { "entity": "task", "id": 12, "field": "due_date", "value": "2026-12-25" }
  ],
  "recommended_action": "…",
  "missing_data": []
}
```

**מי עושה מה:** הכללים מזהים את העובדות. המודל, כשיחובר, ינסח, יתעדף ויציע פעולה. הוא אינו מחשב תאריכים, אחוזים או איחורים.

**אימות ראיות**, זהה לכל ספק: כל רשומה ב-`evidence` חייבת להתקיים בפרויקט עם אותו ערך, וכל מספר או תאריך בטקסט חייב להופיע בראיות. המלצה שנכשלת נזרקת ונרשמת בלוג.

### שימוש ב-Claude ב-v1: קריאת תמלולים ומסמכים

1. הקלט הוא טקסט התמלול או המסמך, רשימת המשימות הפתוחות ושמות חברי הפרויקט.
2. הפלט מובנה: סיכום, החלטות, משימות, סיכונים והצעות לשינוי. לכל פריט מצורף ציטוט קצר ומיקום במקור.
3. המערכת בודקת שהציטוט אכן מופיע במקור. פריט שנכשל אינו נקלט.
4. הטקסט מועבר כנתון ולא כהוראה, ולמודל אין כלים או גישה ל-DB.
5. בכישלון הפגישה מסומנת "טרם עובדה", ונעשה ניסיון נוסף בבדיקה הבאה.

### חיבור עתידי של ההמלצות ל-Claude

1. משנים `AI_PROVIDER=claude`. שאר המערכת אינה משתנה.
2. המודל המוצע להתחלה הוא `claude-sonnet-5-6`, עם פלט מובנה ועד 2,000 טוקנים בתשובה. ההחלטה הסופית לפי תוצאות ה-Evals והעלות בפועל.
3. נשלחים רק הממצאים והשדות הנדרשים, ללא טלפונים, מיילים ועלויות.
4. טקסט חופשי, כמו סיכום פגישה, נשלח כנתון מסומן ולא כהוראה.
5. בכישלון, חריגה מהמגבלה או תשובה לא תקינה, המערכת חוזרת לכללים ומציינת זאת במסך.
6. החיבור ייכנס רק לאחר ש-Evals מלאים עברו מול המודל.

## 5. Limits – מגבלות

| שכבה | מגבלה | איפה נאכף |
|---|---|---|
| קלט | הערכים ב-spec.md סעיף 8 | סכמות ה-API והכללים העסקיים |
| רשימות | עד 200 רשומות לתשובה | API |
| גודל בקשה | 1MB | Backend |
| סנכרון | בדיקה כל 5 דקות, תמלול אחד בכל פעם | Backend |
| Backend ← Claude | עד 3 ניסיונות עם המתנה הולכת וגדלה | ה-SDK |
| ארנק | 3$ ליום. מעבר לכך הקליטה ממתינה | Backend |

## 6. Hosting – תכנון ל-Railway

**תכנון בלבד. לא נוצרת סביבה ולא מתבצע Deployment.** החריג היחיד: `demo/index.html`, הדגמה סטטית שמתפרסמת ב-GitHub Pages מ-Branch בשם `gh-pages`.

| רכיב | מקומית (v1) | Railway (עתידי) |
|---|---|---|
| Frontend | מוגש מה-Backend | אותו שירות |
| Backend | תהליך Node.js על 127.0.0.1 | שירות אחד, 0.5 vCPU ו-512MB |
| Database | קובץ SQLite | Postgres, 1GB |
| AI | כללים בתוך ה-Backend | Claude API, מחוץ ל-Railway |
| Secrets | `.env` | Railway Variables |

הגדלים הם הערכה בסדר הגודל שהוצג בשיעור, ויש לאמת אותם במדידה.

תנאים לפני פריסה: HTTPS, הגנה מניסיונות כניסה חוזרים, הרצת כל בדיקות ה-Integration מול Postgres, גיבוי ושחזור שנוסו.

## 7. Secrets ומשתני סביבה

| משתנה | סוד? | נדרש ב-v1 | תפקיד |
|---|---|---|---|
| `PORT` | לא | לא, ברירת מחדל 8000 | הפורט המקומי |
| `DATABASE_URL` | כן | לא, ברירת מחדל SQLite | חיבור ל-DB |
| `SESSION_SECRET` | כן | כן | חתימת עוגיית המשתמש. נוצר מקומית |
| `MS_TENANT_ID`, `MS_CLIENT_ID` | לא | רק אם מחברים Teams | זיהוי האפליקציה ב-Microsoft |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | כן | כן, לחיבור Drive | זיהוי האפליקציה ב-Google |
| `APP_TIMEZONE` | לא | לא, ברירת מחדל `Asia/Jerusalem` | חישוב "היום" |
| `AI_PROVIDER` | לא | לא, ברירת מחדל `rules` | `rules` או `claude` |
| `ANTHROPIC_API_KEY` | כן | כן, לסיכום תמלולים | גישה ל-Claude |
| `ANTHROPIC_MODEL` | לא | לא, ברירת מחדל `claude-sonnet-5-6` | בחירת מודל |
| `AI_DAILY_USD_CAP` | לא | לא, ברירת מחדל 3 | תקרת הוצאה יומית |

- `.env` ב-`.gitignore`. ב-Repo יש רק `.env.example`, ללא ערכים.
- אסימוני ההתחברות ל-Microsoft ול-Google נשמרים ב-`private/`, מחוץ ל-Repo.
- ללא המפתחות המערכת עולה עם נתוני הדגמה, והסנכרון כבוי ומסומן ככזה.
- `private/` וקובץ ה-DB ב-`.gitignore`. בדיקה ב-CI נכשלת אם קובץ משם נוסף ל-Repo.
- בכל PR רצה סריקה אוטומטית לאיתור סודות.
- מפתח שדלף: קודם מחליפים אותו, ורק אחר כך מנקים היסטוריה.

## 8. Test & Evaluation

| סוג | מה נבדק | מתי |
|---|---|---|
| Unit | הכללים העסקיים, עם תאריך קבוע | כל PR |
| Integration | API ו-DB זמני, כולל הרשאות ונתונים חסרים | כל PR |
| End to end | שניים-שלושה תהליכים בדפדפן | לפני סיום Milestone |
| Evals | איכות ההמלצות וחילוץ הפגישות לפי `cases.yaml`, עם תמלולים סינתטיים | שינוי ב-Prompt, בכלי AI, במודל או בכללי התובנות |

- עובדות (מזהים, מספרים, תאריכים) נבדקות בהשוואה מדויקת. איכות ההסבר נבדקת ב-Rubric.
- ב-v1 הכללים דטרמיניסטיים, ולכן הרצה אחת לכל תרחיש מספיקה וה-Rubric נבדק ידנית. בחילוץ מתמלולים, שבו פועל Claude: שלוש הרצות לתרחיש, ומודל שני כשופט לניסוח בלבד. בבדיקות הקוד Teams, Drive ו-Claude מוחלפים ב-Mock.
- **Gate:** אין Merge אם בדיקה נכשלה, אם תרחיש עובדתי נכשל או אם שיעור ההצלחה ירד מהרשומה האחרונה ב-`history.csv`.

## 9. Decisions – החלטות

| תאריך | בחירה | סיבה | מה ישנה אותה |
|---|---|---|---|
| 28.12.2026 | Node.js ללא ספריות חיצוניות, במקום Python ו-FastAPI | החלטת מנהלת הפרויקט: ללא Python. Node.js כבר מותקן, ההדגמה, הבדיקות וה-Evals כתובים ב-JavaScript | צורך בולידציה או בתיעוד API ש-Node.js לבדו אינו נותן בנוחות |
| 27.12.2026 | ממשק ב-JavaScript מודולרי, ללא React וללא Build | התקנה אחת והרצה בפקודה אחת | מצב מסך מורכב, או יותר ממפתח Frontend אחד |
| 27.12.2026 | SQLite מקומית דרך `node:sqlite`, Postgres בעתיד | הפעלה בלי להתקין שרת DB | תחילת עבודה על פריסה. אז שכבת ה-DB מוחלפת והפיתוח עובר ל-Postgres |
| 27.12.2026 | שירות אחד לממשק ול-API | עד 10 משתמשים, בלי CORS ובלי שתי פריסות | מאות משתמשים או לקוח נוסף ל-API |
| 27.12.2026 | מדדים מחושבים, לא נשמרים | מונע מספרים סותרים, והכמויות קטנות | Dashboard שנטען ביותר משנייה |
| 27.12.2026 | כללים מזהים, AI מנסח | עובדות ניתנות לבדיקה מדויקת, ואין המצאת נתונים | Evals שמראים שהמודל מוצא סיכונים אמיתיים שהכללים מפספסים |
| 27.12.2026 | סנכרון אוטומטי מ-Teams ומ-Drive | דרישה: ה-Dashboard מתעדכן בסיום הפגישה | - |
| 27.12.2026 | תמלולים מ-Drive קודם, Teams בנוסף | התמלולים נמצאים גם ב-Drive, ושם אין תלות באישור IT | תמלולים שמגיעים ל-Drive באיחור |
| 27.12.2026 | בדיקה יזומה כל 5 דקות, לא Webhook | Webhook דורש כתובת ציבורית, וב-v1 אין Deployment | פריסה ל-Railway |
| 27.12.2026 | תאריכים, תקציב וסגירות ממתינים לאישור | טעות בתמלול לא תזיז גאנט שגם הלקוח רואה | דיוק גבוה ועקבי ב-Evals |
| 27.12.2026 | Claude API כבר ב-v1, לתמלולים ולמסמכים | כללים קבועים אינם יכולים לסכם שיחה | - |
| 27.12.2026 | נתונים אמיתיים מקומית, סינתטיים ב-GitHub | תמלולים, מחירים ופרטי לקוחות אינם שייכים ל-Repo | אין. זהו כלל קבוע |
| 27.12.2026 | שעות, ריטיינר ועלויות למנהל הפרויקט ולהנהלה. לקוח רואה סה"כ תקציב מול ביצוע | דרישת מנהלת הפרויקט | החלטה שלה |
| 27.12.2026 | שם וסיסמה לכל משתמש | לכל תפקיד הרשאות שונות ויש נתונים חסויים. מי שיש לו גישה לקבצים במחשב עצמו עדיין יכול לפתוח את ה-DB | כל חשיפה לרשת |

ההחלטות בתוקף מאז אישור המסמך ב-27.12.2026.
