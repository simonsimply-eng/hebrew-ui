# hebrew-mode – Claude Code plugin

Makes Claude Code answer and work in Hebrew by default. At the start of every session it loads a short set of rules: explanations in Hebrew; code, commands, paths and error messages left in English; and line formatting that stays readable in terminals without right-to-left support. It also adds the `/hebrew-mode:hebrew` skill to re-apply the rules or explain an on-screen prompt in Hebrew.

It does not translate Claude Code's own interface (menus, permission prompts, `/help`). No plugin can. See the main README for the full picture.

Install:

    /plugin marketplace add simonsimply-eng/hebrew-ui
    /plugin install hebrew-mode@hebrew-ui

Or try it for one session: `claude --plugin-dir ./claude-code/hebrew-mode`
