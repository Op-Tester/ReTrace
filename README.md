# ReTrace

> **Spot the pattern. Correct the course.**

ReTrace is an academic performance and mistake-analysis platform built for students in Classes 10–12. It helps students turn graded tests and mock exams into structured mistake logs—separating conceptual gaps from formula/sign slips, calculation errors, misreads, and time pressure.

## Tech Stack

- **React 19** (JavaScript) + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite` with CSS-first `@theme` and `@custom-variant dark`)
- **React Router** (`react-router-dom`)
- **Lucide React** (`lucide-react`)

## Project Structure

```text
├── public/
│   └── retrace-logo.svg          # Canonical brand mark & favicon
├── src/
│   ├── components/
│   │   ├── AppShell.jsx          # Desktop sidebar + mobile bottom navigation bar
│   │   ├── BrandLogo.jsx         # Shared logo lockup using /retrace-logo.svg
│   │   ├── MistakeCategoryIndicator.jsx
│   │   └── ThemeToggle.jsx       # Persistent light/dark theme switch
│   ├── context/
│   │   ├── TestsContext.jsx      # Session state for sample and newly logged tests
│   │   └── ThemeContext.jsx      # LocalStorage-backed light/dark theme provider
│   ├── data/
│   │   └── sampleTests.js        # Class 12 sample tests & analysis utilities
│   ├── pages/
│   │   ├── AddTestPage.jsx       # /app/tests/new
│   │   ├── DashboardPage.jsx     # /app
│   │   ├── LandingLoginPage.jsx  # /
│   │   ├── ProfilePage.jsx       # /app/profile
│   │   ├── TestAnalysisPage.jsx  # /app/tests/:testId
│   │   └── TestsListPage.jsx     # /app/tests
│   ├── routes/
│   │   └── AppRoutes.jsx         # Central route table
│   ├── styles/
│   │   └── tokens.css            # Light & dark semantic design tokens
│   ├── App.jsx
│   ├── index.css                 # Tailwind v4 entry + @theme configuration
│   └── main.jsx
├── .env.example                  # Blank environment variable placeholders
├── .gitignore
└── index.html
```

## Implemented Routes

- `/` — Landing & visual Sign-In view with **Explore Demo** action
- `/app` — Home Dashboard (performance overview, mistake pattern breakdown, recent tests)
- `/app/tests` — Searchable and filterable archive of logged tests
- `/app/tests/new` — Add a Test form with dynamic question mistake entries
- `/app/tests/:testId` — Individual Test Analysis view
- `/app/profile` — Student context, appearance preference, and mistake taxonomy guide

## Setup & Commands

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Run production build
npm run build

# Preview production build
npm run preview
```
