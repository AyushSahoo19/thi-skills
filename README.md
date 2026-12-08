# THI Skills

**THI Skills** is a visual skill-roadmap, syllabus-architecture, and cross-platform course recommendation platform built with Next.js 15, React 19, Tailwind CSS v4, Prisma, React Flow, and Vercel AI SDK v4 powered by Google Gemini.

## Key Capabilities

- **Visual Blueprint & 5-Tier Reference Architecture:** Bottom-up 15-layer isometric stack with inline phase mapping, phase switcher (`Phase 1..N`), 5-section curriculum cards, and a Domain Explorer with concept-to-course coverage.
- **Interactive Flow Explainer:** Transformer-style 6-stage interactive visual flow linking `Layers -> Phases -> Topics -> Courses & Coverage Matrix -> Best Picks & Categories -> Books & Resources`, complete with hover path tracing, `Theory <-> Hands-On` weighting slider, Softmax score inspector, and direct click-through navigation.
- **Cross-Platform Course Recommendation Engine:** Evaluates courses across Coursera, Udemy, YouTube, University/OCW, and Specialized platforms by coverage, depth, hands-on rigor, visual intuition, and selected learning purpose (`Mental Map`, `Career`, `Builder`, `Academic`, `Rapid`).
- **Segregated Learning Ecosystem & 30-Day Guidance:** Books (with chapter guides), articles, visualizers, projects, daily pacing routines, and anti-trap guardrails.
- **Grounded Agentic AI Copilot:** Powered by Vercel AI SDK v4 + Google Gemini (`gemini-3.5-flash-lite`) with Zod-validated structured tool actions (switch purpose, complete phases, add resources, generate complete 6-phase custom skill blueprints).

## Local Development

```bash
npm install
cp .env.example .env
# Add your GOOGLE_GENERATIVE_AI_API_KEY in .env
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000` (landing page) or `http://localhost:3000/studio` (interactive studio).

## Deployment on Vercel

- Set `GOOGLE_GENERATIVE_AI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.5-flash-lite`) in Vercel Project Environment Variables.
- On Vercel Serverless Functions, `src/lib/db.ts` automatically bootstraps the pre-seeded `prisma/seed.db` snapshot into writable `/tmp` on cold start. For permanent multi-instance PostgreSQL storage, switch to `prisma/schema.supabase.prisma` and connect Supabase/Neon via Vercel Storage.
