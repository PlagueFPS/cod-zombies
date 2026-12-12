---
name: send-broadcast
description: Preview and deliver newsletter broadcasts for guide releases, new features, and policy updates with the send-broadcast CLI. Use when announcing site content or sending newsletter emails.
---

# Send newsletter broadcasts

CLI: `scripts/send-broadcast.ts` (`vpr broadcast`). Inspect authoritative subcommands, flags, and allowed choices with:

```bash
vpr broadcast -- -h
vpr broadcast -- <content|feature|policy> -h
```

## Guardrails

- **Dry-run first:** omitting `--send` / `-s` renders and prints the preview without calling Resend. Always verify the dry-run metadata, guide URL, bullets, and plain-text body before sending.
- **Real delivery:** passing `-s` / `--send` emails every newsletter subscriber. Never pass `--send` during tests or verification.
