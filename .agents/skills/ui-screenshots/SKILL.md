---
name: ui-screenshots
description: Capture before and after screenshots of a UI change on the Call of Duty: Zombies Guides site, at desktop and mobile widths in light and dark themes, and pair the ones that differ. Use for any change that alters how the site looks, before filing or updating its PR, as AGENTS.md "UI Changes" requires.
---

# UI screenshots

Run `.agents/skills/ui-screenshots/scripts/ui-shots --help` for flags and defaults. Example:

```bash
.agents/skills/ui-screenshots/scripts/ui-shots --base origin/master \
  --page /bestiary/warden \
  --page "/main-quests/black-ops-7/kowakujo@article table"
```

For quick visual checks of the current checkout without diffing a base worktree, pass `--current`. Pass `--pad <px>` to include surrounding context around `@selector` crops (useful for spacing and outer edges).

## Page selection

- Include every surface the diff touches plus one untouched control page (an identical pair confirms no unintended bleed).
- For token or shared-component changes, sample one page of each kind (guide, listing, detail) and name skipped pages in the PR.
- Hover cards, tooltips, dialogs, and the interactive map are not captured automatically; capture those manually when affected.

## Review & report

- Open every paired image in `compare/` before reporting. Ignore pure pixel noise (animated images, timestamps), and fix any unintended regression before filing.
- Add changed pairs to the PR description when image upload is available; otherwise list their absolute paths and show the most important ones inline, noting page, width, and theme.
