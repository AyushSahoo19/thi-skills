# THI Skills — Master Production Tracker & Development Roadmap

> **Living Status Document** — Use this file to continuously track completed milestones (`[x]`), pending launch tasks (`[ ]`), and upcoming product phases for **THI Skills**.

- **Last Updated:** 2026-12-11
- **Live Domain:** https://thi-skills.com (`www.thi-skills.com` -> `308` redirect)
- **Vercel Preview/Backup:** https://thi-skills.vercel.app
- **GitHub Repo:** https://github.com/AyushSahoo19/thi-skills
- **Core Stack:** Next.js 15 · React 19 · Tailwind CSS v4 · Supabase (PostgreSQL + Auth + RLS) · Vercel AI SDK v4 (`gemini-3.5-flash-lite`) · Vercel Analytics · Hostinger DNS

---

## Overall Progress Tracker

| Phase | Focus Area | Status | Completion |
| :--- | :--- | :--- | :--- |
| **Foundation (MVP)** | Core Platform, Visual Blueprints, Supabase DB/Auth, Custom Domain & Analytics | **Completed** | `100%` |
| **Phase A** | Monetization (Razorpay), Legal Compliance, Custom SMTP, Google OAuth, WAF & SEO | **95% Live · Google OAuth & Test Billing Active** | `95%` |
| **Phase B** | Personal Learner Dashboard, Project Workspace & Public Proof-of-Work Portfolio | **Planned** | `0%` |
| **Phase C** | Job Trend Intelligence, Domain Skill Analyzer & AI ATS Resume Builder | **Planned** | `0%` |
| **Phase D** | Real-Time Startups, Agencies & Brands Directory + Direct One-Click Apply | **Planned** | `0%` |
| **Phase E** | Global USD Billing, Automated Course Refresh/Affiliates & Mobile/Community | **Future** | `0%` |

---

## Completed Milestones (Live in Production Today)

### 1. Domain, Hosting, CI/CD & Analytics
- [x] Created public GitHub repo (`AyushSahoo19/thi-skills`) with automatic Vercel Production deployments on `main`
- [x] Purchased `thi-skills.com` on Hostinger and configured exact Vercel DNS (`A` `@` -> `216.198.79.1`, `CNAME` `www` -> `8d09a4ba3288f692.vercel-dns-017.com`)
- [x] Verified both `thi-skills.com` (`200 OK`) and `www.thi-skills.com` (`308` -> root) with automatic HTTPS/SSL
- [x] Installed `@vercel/analytics` and wired `<Analytics />` globally in `src/app/layout.tsx` (verified live `/_vercel/insights/script.js`)
- [x] Added custom THI Skills Chrome tab favicon (`src/app/icon.svg`), Apple Touch Icon (`src/app/apple-icon.tsx`), and viewport metadata

### 2. Frontend UI/UX & Interactive Learning Studio
- [x] Built premium **THI Skills** Homepage (`/`) with full-width curved Cobalt Blueprint hero, frosted-glass preview cards, live dashboard preview, and domain roadmap launchers
- [x] Redesigned Pricing section with student-friendly Indian INR (`₹`) plans: Free Starter (`₹0`, 10 maps), Pro Monthly (`₹299/mo`, 100 maps/mo), Yearly Career Pass (`₹2,499/yr`, unlimited) + upcoming Career/Hiring roadmap showcase
- [x] Built Interactive Studio (`/studio`) with:
  - [x] **Visual Blueprint** — tier stack layers, horizontal `Phase 1..N` switcher buttons, 5-section structured Phase cards, linked topics & courses
  - [x] **Domain Explorer** — horizontal Major Domain switcher with subfield/concept breakdown & course coverage tags
  - [x] **Course Recommendation & Comparison Engine** — purpose-driven top pick, syllabus coverage breakdown, and cross-platform comparison matrix
  - [x] **Flow Explainer** — Transformer-Explainer-inspired clickable end-to-end visual flow (Layers -> Phases -> Topics -> Courses -> Best Picks -> Categories -> Books & Resources)
  - [x] **Phased Syllabus, Segregated Resources & 30-Day Guidance** — topic checklists, books/articles/visuals segregation, and structured daily guidance
  - [x] **AI Learning Copilot** — grounded advisor aware of the active skill, phase, and learning purpose
- [x] Full mobile, tablet, and desktop responsive layouts (mobile nav drawer, studio slide-over Skills & Phases drawer, responsive grids) + hover pointer fixes

### 3. Permanent Cloud Database, Auth, Security & Agentic AI
- [x] Provisioned dedicated Supabase Cloud PostgreSQL project (`thi-skills`, `us-east-1`) with 10 normalized `snake_case` tables, `timestamptz`, native `jsonb`, and explicit FK indexes
- [x] Seeded 5 flagship skill blueprints (31 phases, 124 modules, 22 courses, 60 resources)
- [x] Enabled Row Level Security (RLS) across all public tables using optimized `(select auth.uid())` policies — **0 Security Advisor warnings**, **0 unindexed foreign keys**
- [x] Wired Supabase Auth (`/login`, `/auth/callback`, `AuthModal`, `src/middleware.ts`) and updated Production Site URL & Redirect URLs to `https://thi-skills.com`
- [x] Implemented PostgreSQL atomic distributed rate limiting (`public.consume_user_rate_limit`, `SECURITY INVOKER`) with `X-RateLimit-*` response headers
- [x] Connected live **Google Gemini (`gemini-3.5-flash-lite`)** via Vercel AI SDK v4 for structured blueprint generation (`/api/skills/generate`) and grounded Copilot chat (`/api/chat`)

---

## Phase A: Monetization, Compliance & Launch Hardening

### P0 — Required Before Accepting Paid Users
- [x] **Mandatory Legal & Compliance Pages (Required for Razorpay KYC):**
  - [x] `/terms` — Terms & Conditions
  - [x] `/privacy` — Privacy Policy
  - [x] `/refund` — Refund & Cancellation Policy (5–7 business days refund window)
  - [x] `/contact` — Contact Us (support email, hours, operational city/state)
  - [x] Link all 4 pages cleanly in the global footer
- [ ] **Razorpay Payment Integration (INR — UPI, Cards, Netbanking):**
  - [x] Authored Supabase SQL migration (`supabase/migrations/20261211_add_billing_subscriptions_and_quotas.sql`) for `user_subscriptions`, `payment_orders`, and `usage_quotas` with strict RLS & monotonic usage trigger
  - [x] Built `POST /api/payments/create-order` (server-signed Razorpay order)
  - [x] Built `POST /api/payments/verify` (timing-safe HMAC-SHA256 signature verification)
  - [x] Built `POST /api/payments/webhook` (`payment.captured`, `order.paid`, `payment.failed` source-of-truth handler)
  - [x] Built `GET /api/billing/status`, connected Pricing CTA buttons on `/` to Razorpay Checkout, and added live Plan/Quota badge + Billing modal in `/studio`
  - [x] Added `SUPABASE_SERVICE_ROLE_KEY` & `RAZORPAY_WEBHOOK_SECRET` in Vercel — **verified live (`200 {"received":true}` on `https://thi-skills.com/api/payments/webhook`)**
  - [x] Executed `supabase/migrations/20261211_add_billing_subscriptions_and_quotas.sql` in Supabase (`user_subscriptions`, `payment_orders`, `usage_quotas` live with RLS)
  - [x] Signed up on Razorpay & configured Test Mode keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`) in Vercel — **verified live on `https://thi-skills.com` (`razorpayMode: "test"`)**
  - [ ] Complete Razorpay KYC & swap Test keys to `rzp_live_...` keys in Vercel
- [x] **Server-Side Plan Quota Enforcement:**
  - [x] Enforced `10` total maps (Free), `100/month` (Pro Monthly), and `Unlimited` (Yearly Career Pass) inside `/api/skills`, `/api/skills/generate`, and `/api/chat`
  - [x] Displayed live remaining quota and inline upgrade CTA inside `GenerateSkillModal` and `/studio`
- [ ] **Custom SMTP for Supabase Auth Emails:**
  - [ ] Claim free `@thi-skills.com` email in Hostinger (`support@thi-skills.com` / `no-reply@thi-skills.com`) or connect Resend
  - [ ] Configure Custom SMTP in Supabase Auth Dashboard so sign-up emails bypass the default mailer rate limit

### P1 — High-Impact Growth, Security & Reliability
- [x] **Google OAuth ("Continue with Google"):**
  - [x] Wired `"Continue with Google"` button, PKCE `/auth/callback` (`x-forwarded-host`), `/?code=` middleware fallback & Google `full_name` mapping (`af9552b`)
  - [x] Enabled Google provider in Supabase Auth Providers with Google Cloud OAuth Client ID & Secret — **verified & tested live on `https://thi-skills.com`**
- [ ] **Vercel Firewall / WAF Rules:** Configure edge rate-limiting rules in Vercel Dashboard (`thi-skills -> Firewall`) for `/api/skills`, `/api/skills/generate`, and `/api/chat`
- [x] **SEO & Social Share Previews:**
  - [x] Added `src/app/sitemap.ts` and `src/app/robots.ts`
  - [x] Added dynamic OpenGraph preview card (`src/app/opengraph-image.tsx`) & OpenGraph/Twitter metadata in `src/app/layout.tsx`
  - [ ] Submit `https://thi-skills.com/sitemap.xml` to Google Search Console
- [x] **Performance Observability:** Installed `@vercel/speed-insights` and mounted `<SpeedInsights />` in `src/app/layout.tsx`

---

## Future Development Plan — Full Skill-to-Career Ecosystem

### Phase B — Personal Learner Workspace & Proof-of-Work Portfolio
- [ ] **Personal Learner Dashboard (`/dashboard`):** Saved roadmaps, phase completion progress bars, daily learning streaks, weekly hour targets, and persistent 30-day schedule check-ins
- [ ] **Workspace Project Manager (`/workspace/projects`):** Attach shipped projects to specific phases/skills with GitHub URLs, live demo links, screenshots, architecture notes, and tech tags
- [ ] **Public Shareable Portfolio (`thi-skills.com/u/<username>`):** Auto-generated recruiter-ready profile showing verified completed roadmaps, skill mastery graph, and proof-of-work projects
- [ ] **AI Copilot v2:** Streaming token responses, persistent multi-turn chat history per blueprint in Supabase, and AI-generated **Phase Readiness Quizzes** & flashcards

### Phase C — Job Trends, Domain Skill Intelligence & AI ATS Resume Builder
- [ ] **Real-Time Job Trend & Domain Skill Analyzer (`/trends`):** Domain-wise intelligence (AI/ML, Full-Stack, Data, Product, Design, Cloud, Marketing) displaying trending skills, hiring demand velocity, and India CTC (`LPA`) salary bands
- [ ] **Job Description -> Skill-Gap Bridge:** Paste any JD or pick a target role -> compare against completed THI Skills phases -> auto-generate a targeted gap-closing roadmap
- [ ] **AI ATS Resume Builder (`/resume`):**
  - [ ] Auto-import verified THI Skills competencies, completed phases, and workspace projects
  - [ ] Export clean, ATS-optimized PDF templates
  - [ ] One-click **Tailor to Role** bullet optimizer with ATS keyword match score

### Phase D — Startups, Agencies, Brands & Direct Hiring Marketplace
- [ ] **Real-Time Listings Directory (`/opportunities`):** Verified startups, agencies, brands, and tech companies with auto-filtering by job trends, salary/stipend bands, location/remote, and skill-match percentage
- [ ] **Skill-to-Apply Bridge:** Each listing displays missing skills linked directly to the exact THI Skills phase needed to qualify
- [ ] **Direct One-Click Apply:** Apply directly to startups, brands, and agencies using your **THI Skills Proof-of-Work Portfolio + ATS Resume + Verified Phase Progress**, backed by an in-app **Application Tracker** (`Applied` -> `Shortlisted` -> `Interview` -> `Offer`)
- [ ] **Recruiter / Agency / Brand Partner Portal (B2B Revenue):** Let hiring teams post roles/freelance gigs and discover pre-vetted learners filtered by completed blueprints and shipped projects

### Phase E — Global Scale, Automated Content & Community
- [ ] **Global USD Billing:** Add **Dodo Payments** (Merchant of Record) or Stripe alongside Razorpay for US/EU/global learners
- [ ] **Automated Course Catalog & Affiliate Engine:** Scheduled jobs to refresh course ratings, pricing, and newly released top courses across Udemy/Coursera/YouTube + affiliate links
- [ ] **Community & Mobile:** Study cohorts, peer project reviews, mentor office hours, and installable PWA / Android wrapper

---

## Architecture Overview

```mermaid
flowchart LR
    U["Learners & Visitors"] --> DNS["Hostinger DNS\n(thi-skills.com)"]
    DNS --> V["Vercel Edge & Functions\n(Next.js 15 + Web Analytics)"]
    V --> SB["Supabase Cloud\n(PostgreSQL + Auth + RLS)"]
    V --> AI["Google Gemini API\n(gemini-3.5-flash-lite)"]
    V -. "Phase A" .-> RP["Razorpay Checkout\n& Webhooks (INR)"]
    V -. "Phase A" .-> SMTP["Custom SMTP\n(no-reply@thi-skills.com)"]
    V -. "Phase B-D" .-> ECO["Portfolio, ATS Resume\n& Hiring Marketplace"]
```
