---
name: hebrew
description: Switch Claude Code to Hebrew working mode, or re-apply it mid-session. Use when the user asks to work or answer in Hebrew (עברית, "תענה בעברית", "דבר איתי בעברית"), when Hebrew output looks scrambled in the terminal, or when the user asks what a Claude Code prompt or menu means in Hebrew.
---

# Hebrew mode

Read `rules.md` (next to this file) and follow it from now on in this session. It covers the language rules, what stays in English, and how to format Hebrew so it stays readable in a terminal.

Then confirm in one short Hebrew line that Hebrew mode is on.

## When the user asks about the interface itself

Claude Code's own interface cannot be translated. When the user asks what something on screen means, explain it in Hebrew. The common ones:

- Permission prompt ("Do you want to proceed?" with Yes / Yes, and don't ask again / No): בקשת אישור לפני פעולה. האפשרות הראשונה מאשרת פעם אחת, השנייה מאשרת גם להבא, השלישית מסרבת.
- `/help`: רשימת הפקודות.
- `/config`: הגדרות.
- `/model`: בחירת מודל.
- `/clear`: התחלת שיחה חדשה.
- `/compact`: סיכום השיחה כדי לפנות מקום.
- `/permissions`: ניהול ההרשאות.
- `Esc`: עצירת הפעולה הנוכחית.
- `Shift+Tab`: מעבר בין מצבי הרשאה.

## When Hebrew looks reversed

That is the terminal's text layout, not the text. Offer these, shortest first:

1. Ask for long Hebrew answers in a file, and open it in an editor that handles right-to-left text.
2. Use a terminal with bidirectional text support.
3. Keep working in Hebrew with the short-line rules from the rules file, which stay readable even without that support.

## Turning it off

If the user asks to go back to English, stop applying these rules for the rest of the session and say that the plugin can be disabled with `/plugin`.
