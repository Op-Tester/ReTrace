# ReTrace

> **Spot the pattern. Correct the course.**

ReTrace is an academic performance and mistake-analysis platform built for students in Classes 10–12.

## Tech Stack

- **React 19** (JavaScript) + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite` with CSS-first `@theme` and `@custom-variant dark`)
- **React Router** (`react-router-dom`)
- **Lucide React** (`lucide-react`)
- **Firebase Web SDK v11.4.0** (loaded via official Google CDN ES modules in `src/lib/firebase.js` without npm installation)

## Environment Setup

Copy `.env.example` to `.env` (already gitignored) and populate your existing Firebase Web App configuration and reCAPTCHA Enterprise site key:

```env
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_MEASUREMENT_ID=""
VITE_RECAPTCHA_ENTERPRISE_SITE_KEY=""
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=""
```

## Implemented Routes

- `/` — Landing & Firebase Sign-In (Email/Password + Google) with **Explore Demo** mode
- `/app` — Home Dashboard (performance overview, mistake pattern breakdown, recent tests)
- `/app/tests` — Searchable and filterable archive of logged tests
- `/app/tests/new` — Add a Test form (saves to Firestore when signed in, or session state in Demo Mode)
- `/app/tests/:testId` — Individual Test Analysis view
- `/app/profile` — Student account context, appearance preference, and Firestore read/write verification

## Setup & Commands

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```
