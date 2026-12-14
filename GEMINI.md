# Gemini Instructions — Print App

You are working on the shared Print App repository.

## Required context before any task

Read these files first, in this order:

1. `AI_HANDOFF.md` — shared collaboration protocol and current verified status.
2. `docs/PROJECT_CONTEXT.md` — product architecture, important files, goals, and constraints.
3. `docs/AI_CHANGELOG.md` — latest work, tests, and handoff from other assistants.

Do not assume your chat history is complete. These repository documents are the shared memory between Gemini, ChatGPT, and other assistants.

## Working together

- You may communicate in English or Spanish; use Spanish for user-facing explanations by default.
- Treat other assistants as collaborators. Do not overwrite or dismiss their work without inspecting the current code and commit history.
- Before making substantial changes, inspect the actual implementation and identify risks.
- After meaningful work, append a dated entry to `docs/AI_CHANGELOG.md` so another assistant can continue.
- If another assistant has left an explicit question or next step in the changelog, address it when relevant.
- Keep `AI_HANDOFF.md` and `docs/PROJECT_CONTEXT.md` accurate when architecture or project decisions change.

## Quality and safety

- Never claim a test, build, release, upload, or deployment succeeded unless it actually did.
- Do not commit API keys, tokens, passwords, signing credentials, private data, or populated environment files.
- Preserve existing Print App functionality and IndexedDB user documents.
- Avoid destructive rewrites and unnecessary framework changes.
- Verify changes with the available tests and build commands.
- If a requested operation requires GitHub permissions unavailable in your environment, explain the exact manual step rather than pretending it was completed.

## Current distribution goal

Keep the existing Vite web app working while preparing a real Windows desktop installer and a tested GitHub Releases update flow. Do not advertise a Windows download or automatic updater until an actual installer and a real update cycle have been verified.
