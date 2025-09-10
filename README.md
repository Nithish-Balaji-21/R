# Smart Ration 360° (Mock Mode)

A React + Vite app showcasing Admin, Distributor, and Beneficiary dashboards. The project runs 100% locally using an in-memory Supabase mock with seeded data.

## Quick start

```sh
npm i
npm run dev
```

Open the app and use any of these one-click demo logins on the Auth screen:

- admin@example.com → Admin dashboard
- distributor@example.com → Distributor dashboard
- demo@example.com → Beneficiary dashboard

Or use email/password forms (password is ignored in mock mode).

## Project structure

- src/integrations/supabase/client.ts — switches between real Supabase and mock (USE_MOCK=true)
- src/integrations/supabase/mock.ts — in-memory DB, seed data, no-op realtime
- src/hooks/useAuth.tsx — auth context (works with mock)
- src/pages/Auth.tsx — includes quick demo login buttons
- src/pages/Dashboard.tsx — role router to dashboards
- src/components/dashboards/* — Admin/Distributor/Beneficiary UIs
- src/components/Navigation.tsx — single entry navigation (links simplified in mock)

## Notes

- No external services are required. All data is seeded in-memory.
- Realtime channels are no-ops in mock to keep existing code paths intact.
- To connect a real Supabase backend later, set USE_MOCK=false in `src/integrations/supabase/client.ts` and provide env vars.

## Tech

- Vite, React, TypeScript
- Tailwind CSS, shadcn/ui
