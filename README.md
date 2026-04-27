# AG Edits Studio

Invite-only production workspace for AG Edits — combining an AI Editor Co-Pilot and Maktub.AI (Arabic captioning engine) in a single dark, cinematic app.

---

## Stack

| Layer | Tech |
|---|---|
| Framework | TanStack Start v1 (React 19, SSR, Vite 7) |
| Styling | Tailwind CSS v4 (via `src/styles.css`) |
| UI | shadcn/ui primitives + Lucide + Framer Motion |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions, Realtime, RLS) |
| AI | Lovable AI Gateway → Gemini 2.5 Flash / Pro, GPT-5 |
| Deployment | GitHub → Vercel |
| Package manager | bun |

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/your-org/ag-edits-studio
cd ag-edits-studio
bun install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
LOVABLE_AI_GATEWAY_URL=https://api.lovable.ai/v1
LOVABLE_AI_GATEWAY_KEY=your-gateway-key
VITE_APP_URL=http://localhost:3000
```

### 3. Set up Supabase

**a) Create a project** at [supabase.com](https://supabase.com)

**b) Run the migration:**

```bash
npx supabase db push
# or paste the SQL from supabase/migrations/20240101000000_initial.sql
# into the Supabase SQL Editor
```

**c) Deploy the edge function:**

```bash
npx supabase functions deploy ai-assistant --no-verify-jwt
```

**d) Set edge function secrets:**

```bash
npx supabase secrets set LOVABLE_AI_GATEWAY_URL=https://api.lovable.ai/v1
npx supabase secrets set LOVABLE_AI_GATEWAY_KEY=your-key
```

**e) Create your first admin account** — in the Supabase SQL Editor:

```sql
-- After signing up via the app:
INSERT INTO public.user_roles (user_id, role)
VALUES ('your-user-uuid', 'admin');
```

### 4. Run dev server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000)

> **Note:** On first run, TanStack Router regenerates `src/routeTree.gen.ts` automatically. The pre-generated file is included for CI/type-checking compatibility.

---

## Project Structure

```
ag-edits-studio/
├── src/
│   ├── styles.css              # Tailwind v4 + design tokens
│   ├── router.tsx              # TanStack Router setup
│   ├── client.tsx              # Browser entry
│   ├── ssr.tsx                 # SSR entry
│   ├── routeTree.gen.ts        # Auto-generated (do not edit)
│   ├── routes/
│   │   ├── __root.tsx          # HTML document wrapper + AuthProvider
│   │   ├── index.tsx           # /  → Login page
│   │   ├── app.tsx             # /app  → Auth guard + AppShell layout
│   │   └── app/
│   │       ├── index.tsx       # /app  → Dashboard
│   │       ├── chat.tsx        # /app/chat
│   │       ├── video-feedback.tsx
│   │       ├── effects.tsx
│   │       ├── clip-tutorial.tsx
│   │       ├── image-prompts.tsx
│   │       ├── maktub/
│   │       │   ├── index.tsx   # /app/maktub  → Project list
│   │       │   ├── new.tsx     # /app/maktub/new
│   │       │   ├── $projectId.tsx  # /app/maktub/:id  → Caption editor
│   │       │   └── settings.tsx
│   │       └── admin/
│   │           └── index.tsx   # /app/admin  → Admin panel
│   ├── components/
│   │   ├── layout/             # AppShell, Sidebar, TopBar
│   │   ├── chat/               # ChatInterface, MessageBubble, ChatInput
│   │   ├── maktub/             # ProjectList, AudioUpload, CaptionEditor, ExportPanel
│   │   ├── video-feedback/     # VideoFeedback (frame extraction + AI analysis)
│   │   └── ui/                 # Toaster
│   ├── contexts/
│   │   └── AuthContext.tsx     # Global auth state + role
│   ├── lib/
│   │   ├── supabase.ts         # Browser Supabase client (singleton)
│   │   ├── supabase-server.ts  # Server Supabase client
│   │   ├── ai.ts               # streamAIResponse() + callAI()
│   │   ├── utils.ts            # cn(), time formatters, exportCaptions(), etc.
│   │   └── database.types.ts   # Generated DB types (update with supabase gen types)
│   └── types/
│       └── index.ts            # App-wide TypeScript types
├── supabase/
│   ├── migrations/             # SQL migration
│   └── functions/
│       └── ai-assistant/       # Deno Edge Function (all AI routes)
├── app.config.ts               # TanStack Start config
├── vercel.json                 # Vercel deployment config
└── .env.example
```

---

## Features

### Auth & Roles
- Supabase email/password auth
- Two roles: `admin` and `editor`
- Admin manually creates all accounts (no public signup)
- RLS on every table — data is scoped per user

### Editor Co-Pilot (`/app/chat`)
- Persistent chat with conversation history stored in Supabase
- Streaming SSE responses from Lovable AI Gateway
- Model selector: Gemini Flash (default), Gemini Pro (vision), GPT-5 (premium)
- Image attachments (up to 4)
- Copy-to-clipboard on assistant messages

### Video Feedback (`/app/video-feedback`)
- Upload MP4/MOV/WebM
- Frames extracted client-side via Canvas API (8 frames by default)
- Sent to Gemini Vision via the edge function
- Scene-by-scene critique streamed back

### Effects Tutor, Clip Tutorial, Image Prompts
- All backed by the same `ChatInterface` component
- Specialized system prompts per feature
- Full chat history per session

### Maktub.AI (`/app/maktub`)
Async captioning engine for Arabic + English.

**Workflow:**
1. Upload audio → Supabase Storage (`maktub-audio` bucket)
2. Edge function invoked → status set to `processing`
3. AI transcribes → captions inserted into `maktub_captions`
4. Status updated to `ready` → Supabase Realtime updates the UI
5. Caption editor opens — edit inline, switch languages instantly
6. Export as SRT, VTT, or TXT

**Languages:** Lebanese · فصحى (Fusha) · Arabizi · English

### Admin Panel (`/app/admin`)
- Create user accounts with name, email, password, role
- View team members
- Admin-only access enforced client + server side

---

## Deployment

### Vercel

```bash
# Link and deploy
npx vercel --prod
```

Set these environment variables in the Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `LOVABLE_AI_GATEWAY_URL`
- `LOVABLE_AI_GATEWAY_KEY`

### Supabase Edge Function

The edge function handles **all AI routing** in a single function. Re-deploy after changes:

```bash
npx supabase functions deploy ai-assistant
```

---

## Generating DB Types

After schema changes, regenerate types:

```bash
npx supabase gen types typescript --project-id your-project-id > src/lib/database.types.ts
```

---

## Design System

| Token | Value |
|---|---|
| Background | `oklch(0.12 0.01 270)` |
| Surface | `oklch(0.16 0.015 270)` |
| Accent (mint) | `oklch(0.85 0.18 165)` |
| Secondary (Maktub magenta) | `oklch(0.72 0.25 320)` |
| Font display | Space Grotesk |
| Font body | Inter |
| Font mono | JetBrains Mono |

All tokens are defined in `src/styles.css` via `@theme {}` (Tailwind v4).

---

## License

Private — AG Edits internal use only.
