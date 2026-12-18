# Tempo · Life Planner

A personal, responsive planner for habits, workouts, school, calendar, plans and notes.

## Vercel

- Import this GitHub repository as a Next.js project, production branch `main`.
- Connect a **private** Vercel Blob store. Vercel provides `BLOB_READ_WRITE_TOKEN` or its managed store configuration.
- Add `TEMPO_ACCESS_KEY` as a sensitive production environment variable with at least 32 random characters. Use the same key on all devices. Optional `TEMPO_DISPLAY_NAME` sets the initial greeting.
- Deploy from the Git commit. Subsequent pushes deploy automatically.

The authentication cookie is HTTP-only and signed; data is stored in private Blob storage with ETag conditional writes to prevent lost updates across devices. A missing access key locks the application.

To migrate the original Tempo planner, export its JSON backup in profile settings, open the new planner, and select that file under Import planner backup. Restore rejects overwriting a planner containing records. Personal data and secrets are excluded from the Git repo.

## Local development

Install with `npm ci`, configure environment variables in an ignored `.env.local`, and run `npm run dev`. Use a separate private Blob store for development. Build with `npm run build`.

