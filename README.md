<div dir="rtl" lang="he">

# ממשק עברי – Hebrew UI

ממשק מלא בעברית, מימין לשמאל, למוצרי AI שמגיעים באנגלית בלבד. מתחילים ב-Claude.

[English below](#english)

**מה יש כאן**

1. **תוסף לדפדפן** (Chrome ו-Edge) שמתרגם את הממשק של claude.ai לעברית: תפריטים, כפתורים, הגדרות, חלונות, טקסט רמז בשדות והודעות מערכת. הדף כולו מתהפך לימין-לשמאל.
2. **תוסף ל-Claude Code** (הטרמינל) שגורם ל-Claude לענות ולעבוד בעברית כברירת מחדל.

| לפני | אחרי |
|---|---|
| ![לפני](docs/screenshots/1-before.png) | ![אחרי](docs/screenshots/2-after.png) |

> צילומי המסך של הדף צולמו על **דף הדגמה** שנמצא בתיקייה `tests/mock`, לא על claude.ai האמיתי. ראו "מה נבדק ומה לא" למטה.

## התקנה בשתי דקות

1. מורידים את התיקייה הזאת למחשב (כפתור Code ואז Download ZIP, ואז לחלץ).
2. פותחים בדפדפן את הכתובת `chrome://extensions` (ב-Edge: `edge://extensions`).
3. מדליקים את **Developer mode** בפינה העליונה.
4. לוחצים **Load unpacked** ובוחרים את התיקייה `extension`.
5. פותחים את claude.ai. הממשק בעברית.

אחרי ההתקנה נפתח דף ההגדרות בעברית. אין צורך בחשבון ואין מה להגדיר.

## שימוש

לחיצה על סמל התוסף פותחת חלונית בעברית עם מתג הפעלה לכל אתר. הבחירה נשמרת, והשינוי חל מיד בלי לרענן את הדף.

<img src="docs/screenshots/4-popup.png" width="320" alt="חלונית התוסף">

**מה נשאר באנגלית בכוונה:** קוד, פקודות, נתיבי קבצים, שמות מודלים (Sonnet, Opus) ושמות מוצרים. הם מוצגים משמאל לימין גם בתוך משפט עברי.

**מה לא מתורגם אף פעם:** ההודעות שלך, התשובות של Claude ושמות הצ'אטים. כל פסקה בהן מקבלת כיוון לפי השפה שלה, כך שתשובה בעברית מיושרת לימין ותשובה באנגלית לשמאל.

### דף ההגדרות

![הגדרות](docs/screenshots/5-settings.png)

- **כיוון הדף:** היפוך מלא, טקסט בלבד, או בלי שינוי כיוון. אם משהו בפריסה נשבר בהיפוך מלא, עוברים ל"טקסט בלבד".
- **גופן נוח לעברית:** האותיות העבריות מוצגות ב-Heebo, Assistant או Rubik אם הם מותקנים במחשב, ואחרת בגופן המערכת. האנגלית נשארת בגופן של האתר. שום גופן לא מורד מהרשת.

### תרגומים חסרים

טקסט שאין לו תרגום נשאר באנגלית ונרשם ברשימה מקומית. בדף ההגדרות אפשר:

- לכתוב תרגום משלך ליד כל שורה. הוא מופיע באתר מיד.
- להעתיק את הרשימה בלחיצה ולשלוח אותה, כדי שהמילון ישתפר לכולם.

כדאי לעבור על הרשימה לפני שמשתפים. התוסף מסנן הודעות, שמות צ'אטים, קוד וכתובות, אבל לפעמים נכנס אליה טקסט אישי קצר.

## פרטיות

- התוסף לא שולח שום מידע לשום מקום. אין אנליטיקה, אין מעקב, אין שרת.
- התרגום נעשה ממילון שנמצא בתוך התוסף, בלי שירות תרגום חיצוני.
- ההרשאה היחידה היא `storage`, לשמירת ההגדרות בדפדפן הזה. הן לא מסתנכרנות לחשבון.
- התוסף פועל רק בשלושת האתרים שברשימה.

## Claude Code (הטרמינל): מה אפשר ומה לא

בדקתי במסמכים הרשמיים של Claude Code מה תוסף יכול לשנות.

**אי אפשר:** לתרגם את הממשק של Claude Code עצמו. התפריטים, בקשות האישור, `/help`, הודעות המצב וקיצורי המקשים נשארים באנגלית. אין ל-CLI תמיכה בשפות ממשק, ושום תוסף, skill או hook לא יכול להחליף את הטקסטים האלה. מי שמבטיח "Claude Code בעברית מלאה" לא מדייק.

**אפשר, וזה מה שיש כאן:**

1. Claude עונה, מסביר, שואל ומסכם בעברית, גם כששואלים אותו באנגלית.
2. קוד, פקודות, נתיבים והודעות שגיאה נשארים באנגלית. גם מה שנכתב לקבצי הפרויקט (קוד, הערות, commit) נשאר בשפת הפרויקט.
3. כללי כתיבה לטרמינל: כל שורה מתחילה במילה עברית, וכל פקודה או נתיב מופיעים בשורה משלהם. כך הטקסט נשאר קריא גם בטרמינל שלא יודע להציג ימין-לשמאל.
4. הפקודה `/hebrew-mode:hebrew` מסבירה בעברית מה אומרת בקשת אישור או פקודה שמופיעה על המסך.

**התקנה** (אחרי שהתיקייה נמצאת ב-GitHub):

```
/plugin marketplace add simonsimply-eng/hebrew-ui
/plugin install hebrew-mode@hebrew-ui
```

לניסיון בלי התקנה, מתוך התיקייה הזאת:

```
claude --plugin-dir ./claude-code/hebrew-mode
```

**אפשרות נוספת, בלי תוסף:** להוסיף לקובץ `~/.claude/settings.json` את השורה הבאה. זו הגדרה רשמית שקובעת את שפת התשובות, וגם את שפת ההכתבה הקולית:

```json
{ "language": "hebrew" }
```

**מגבלה שכדאי לדעת:** בחלק מהטרמינלים עברית מוצגת הפוכה או מבולגנת. זו התנהגות של הטרמינל ולא של Claude, ואין לה פתרון רשמי. הכללים שבתוסף מקטינים את הבעיה, ולטקסט ארוך אפשר לבקש מ-Claude לכתוב לקובץ ולפתוח אותו בעורך.

## הוספת תרגומים (בלי לדעת לתכנת)

המילון של כל אתר הוא קובץ אחד בתיקייה `extension/sites`. לדוגמה `claude.ai.json`:

```json
{
  "New chat": "צ'אט חדש",
  "{n} messages": "{n} הודעות"
}
```

- בצד שמאל הטקסט באנגלית, בצד ימין התרגום.
- טקסט שמשתנה (מספר, שם) נכתב בסוגריים מסולסלים, באותו שם בשני הצדדים.
- אין צורך לדייק ברווחים, באותיות גדולות, בסוג הגרש או בנקודה בסוף. התוסף מתאים לבד.
- סגנון: ניסוח ניטרלי, שם פעולה ולא ציווי ("שמירה" ולא "שמור").

אחרי שינוי בקובץ לוחצים על כפתור הרענון של התוסף בדף `chrome://extensions`.

## הוספת אתר חדש

שלושה צעדים, בלי לגעת בקוד התוסף:

1. קובץ מילון חדש בתיקייה `extension/sites`, למשל `example.com.json`.
2. רשומה בקובץ `extension/sites/sites.json`: שם האתר, הכתובת, שם קובץ המילון, ורשימת `content` של האזורים שאסור לתרגם (הודעות, כותרות של משתמשים).
3. הכתובת של האתר בשתי רשימות הכתובות שבקובץ `extension/manifest.json`.

הפקודה `npm test` בודקת שהמילון תקין ושלא נשכח אחד הצעדים.

## מה נבדק ומה לא

**נבדק:** 21 בדיקות ללוגיקת ההתאמה ולתקינות המילונים, ו-17 בדיקות מקצה לקצה שמעלות את התוסף האמיתי בדפדפן Chromium מול דף הדגמה: תרגום, היפוך כיוון, תוכן דינמי, שחזור מלא בכיבוי, החלונית ודף ההגדרות. התוסף ל-Claude Code נבדק מול Claude Code אמיתי.

**לא נבדק:** התוסף עדיין לא הורץ מול claude.ai האמיתי עם חשבון מחובר, כי סביבת הפיתוח לא יכלה לגשת אליו. המשמעות:

- המילון (כ-440 מחרוזות) נכתב לפי היכרות עם הממשק. חלק מהניסוחים באתר שונים בוודאי, והם יופיעו ברשימת התרגומים החסרים.
- הסלקטורים שמסמנים הודעות וכותרות צ'אטים ב-claude.ai לא אומתו. אם הודעות מתורגמות בטעות, מתקנים את רשימת `content` בקובץ `sites.json`.
- היפוך מלא של הפריסה עלול לשבור מקומות שבהם האתר ממקם רכיבים בצורה קשיחה. לשם כך קיים מצב "טקסט בלבד", ותיקונים נקודתיים נכנסים לקובץ `extension/sites/claude.ai.css`.

**ChatGPT ו-Gemini:** ל-ChatGPT יש כבר עברית רשמית בהגדרות (בהגדרות, תחת App language), וייתכן ש-Gemini מוצג בעברית לפי שפת חשבון Google. לכן המילונים שלהם קטנים (כ-45 מחרוזות), כבויים כברירת מחדל, ונועדו בעיקר להראות שהוספת אתר היא קובץ אחד.

## למה כך (בקצרה)

- **מילון ולא תרגום מכונה:** צפוי, מיידי, פרטי, וקל לתיקון על ידי כל אחד.
- **החלפת טקסט במקום, בלי לשנות את מבנה הדף:** claude.ai בנוי ב-React. כלים שעוטפים טקסט ברכיבים חדשים (כמו תרגום הדף של הדפדפן) גורמים לאתרים כאלה לקרוס. התוסף משנה רק את התוכן של צומתי טקסט קיימים, וכשהאתר מעדכן טקסט הוא מתרגם אותו שוב.
- **תוסף ולא userscript:** מתג לכל אתר, דף הגדרות ואחסון מקומי מגיעים מובנים, וההתקנה לא דורשת תוסף נוסף.
- **אין גופן מצורף:** כדי שהאתר יטען גופן מתוך התוסף צריך לחשוף קבצים של התוסף לאתר. העדפתי גופנים שכבר מותקנים במחשב.

</div>

---

<a id="english"></a>

# Hebrew UI

A full Hebrew, right-to-left interface for AI products that ship in English only, starting with Claude.

- **Browser extension** (Chrome / Edge, Manifest V3): translates the claude.ai interface from a JSON dictionary and mirrors the layout to RTL.
- **Claude Code plugin**: makes Claude Code answer and work in Hebrew by default.

## Install (two minutes)

1. Download this folder and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the `extension` folder.
5. Open claude.ai.

The popup has one on/off switch per site. The choice is remembered and applies live, without a reload.

## How it works

- `extension/sites/sites.json`: the site registry (hosts, dictionary file, selectors for user content that must never be translated, terms to keep in English).
- `extension/sites/<site>.json`: one flat English-to-Hebrew dictionary per site. Keys with `{placeholders}` are patterns.
- `extension/core/matcher.js`: pure matching logic. Normalizes whitespace, quotes, ellipsis and case; tolerates added or dropped trailing punctuation; falls back to patterns; decides what goes to the missing list.
- `extension/core/engine.js`: walks text nodes and five attributes (`placeholder`, `title`, `aria-label`, `data-placeholder`, `alt`), rewrites them in place, and follows changes with a MutationObserver. It never adds, removes or wraps elements, which is what keeps React apps stable. Turning a site off restores every original string.
- `extension/content.css`: RTL rules. Code, `kbd`, math and technical inputs stay LTR; what you type follows the direction of its first letter.

Unknown strings stay in English and are collected locally. The settings page lets you translate them yourself (applied immediately) or copy them as ready-to-paste JSON.

## Adding a site

1. Add a dictionary file in `extension/sites/`.
2. Add an entry to `extension/sites/sites.json`.
3. Add the site's address to the two match lists in `extension/manifest.json`.

`npm test` checks the dictionary and that no step was missed.

## Privacy

No network requests, no analytics, no remote code. The only permission is `storage`, and it uses `chrome.storage.local` (not synced). The end-to-end test asserts that the only `fetch` calls in the code read files packaged inside the extension.

## Claude Code: what is and is not possible

Checked against the official Claude Code docs:

- **Not possible:** translating the CLI's own interface. Menus, permission prompts, `/help` and status text are English-only, there is no interface locale setting, and plugins, skills and hooks cannot replace those strings.
- **Possible, and shipped here:** the `hebrew-mode` plugin loads a rules file at session start, so Claude answers in Hebrew, keeps code, commands, paths and error messages in English, keeps repository content in the project's language, and formats lines so they stay readable in terminals without bidirectional text support. The `/hebrew-mode:hebrew` skill re-applies the rules and explains on-screen prompts in Hebrew.
- **Also available without a plugin:** `{ "language": "hebrew" }` in `~/.claude/settings.json`, an official setting for the response and dictation language.
- **Known limit:** some terminals display Hebrew reversed. That is the terminal's text layout and has no documented fix.

Install: `/plugin marketplace add simonsimply-eng/hebrew-ui`, then `/plugin install hebrew-mode@hebrew-ui`. To try it without installing: `claude --plugin-dir ./claude-code/hebrew-mode`.

## Tests

```
npm test           # 21 unit tests: matching logic and dictionary validity (Node 20+, no dependencies)
npm run test:e2e   # 17 checks: loads the real extension in Chromium against a demo page (needs Playwright)
```

## Not yet verified

The extension has not been run against the live, logged-in claude.ai, because the build environment could not reach it. The page screenshots above are of the demo page in `tests/mock`. Expect three kinds of follow-up after the first real run: strings whose wording differs from the dictionary (they will show up in the missing list), content selectors in `sites.json` that need adjusting, and layout spots that need a rule in `extension/sites/claude.ai.css` (or the "text only" RTL mode in the meantime).

ChatGPT already offers Hebrew in its own settings, and Gemini may follow the Google account language, so their dictionaries are small samples and are off by default.

## License

MIT
