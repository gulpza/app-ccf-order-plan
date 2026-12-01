# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server on `127.0.0.1:5173`
- `npm run build` / `npm run preview` — production build into `dist/` / serve it
- `npm run lint` — ESLint (`--max-warnings 0`); note there is no ESLint config file checked in, so lint may fail until one is added
- `npm run deploy` — builds then publishes `dist/` to GitHub Pages via `gh-pages` (`homepage` in package.json); `vercel.json` also provides an SPA rewrite for Vercel hosting
- No test runner is configured.

## Architecture

React 18 + Vite SPA (JavaScript/JSX, no TypeScript) for a LINE LIFF mini-app used by a farm ("ฟาร์มจระเข้") to manage vegetable order plans. UI is Thai-language, built with plain Bootstrap (CSS classes only, no react-bootstrap) and FontAwesome.

**Backend is Google Apps Script web apps fronted by Google Sheets**, not a conventional REST API. Three URLs come from env vars (misleadingly named `*_API_KEY`, they are full script URLs):
- `VITE_SHEET_FARM_API_KEY` — main farm API (orders, users, profile)
- `VITE_SHEET_PRODUCTION_VOLUME_API_KEY` — production data (used by `ReportDelivery` and `ReportWeight`)
- `VITE_SHEET_FOREIGN_MATTER_API_KEY` — foreign-matter (สิ่งแปลกปลอม) data (used by `ReportForeignMatter`)

Requests are `axios.get` with query params or `axios.post` with `URLSearchParams`, selecting behavior through an `action` param (e.g. `get-user-line`). There is no central API client: pages (`PlanOrders`, `ReportWeight`, `ReportDelivery`, `ReportForeignMatter`, `Profile`, `UserRegistration`), and `hooks/useUser.js` each call the script URL directly, so API changes may touch several files.

Other env vars: `VITE_LIFF_ID` (LINE LIFF app ID), `VITE_ENV` (`development` enables VConsole; `?debug=true` in the URL enables it anywhere). `.env` holds real values — don't print or commit them.

**LIFF auth flow:** `utils/liff.js` is a singleton `LIFFService` wrapping `@line/liff` (init, login, profile, flex-message share). `hooks/useLIFF.js` initializes it and stores `userId` in `localStorage`. `Components/LIFFAuthGuard.jsx` is the guard component. In `App.jsx`, `<LIFFAuthGuard>` wraps all routes (login gate) and `ProtectedRoute` loads the profile via `getUserProfile` (stored in `localStorage.profile`), redirecting to `/register` only when the user is genuinely not found (errors show a retry). Unregistered users are meant to be redirected to `/register`. See `LIFF_SETUP.md` (Thai) for LINE console / ngrok setup.

**Routing** (`App.jsx`, react-router v6 `BrowserRouter`): `/` → `/plan/orders`; also `/reports`, `/report/weight`, `/report/delivery`, `/report/foreign-matter`, `/profile`, public `/register`. Each page renders its own `AppHeader` and `BottomNavigation`.

**Code splitting:** `PlanOrders` (the landing page) is imported eagerly; every other page is `React.lazy` in `App.jsx` behind a `Suspense` fallback. So any global dependency a page needs on first paint must be imported from `main.jsx`/`App.jsx`, not from a lazy page — e.g. Bootstrap's CSS is imported once in `main.jsx` (importing it only in a report page leaves the landing page unstyled until that page is visited).

**Loading UI:** all full-screen and overlay loading states (LIFF init in `LIFFAuthGuard`, profile check in `ProtectedRoute`, `PageLoading`, and each page's fetch overlay) use the shared `Components/LoadingLeaf.jsx` (animated basil-leaf SVG). Loading screens deliberately set no background colour so they match the app's default (same as `PlanOrders`). Small in-button spinners remain Bootstrap `spinner-border-sm`.

**Page layout conventions:** the report pages (`ReportWeight`, `ReportForeignMatter`) and `Profile` share a look — Bootstrap cards with `borderRadius` 14–20px, light shadow, brand green `#2d5a3d`, content capped at `maxWidth: 720`, and `paddingBottom: 90px` so the fixed `BottomNavigation` doesn't cover content. Report results stay as tables (not card lists), with the row count shown as a badge in the table's card header.

**Order status** is a Thai-string enum (`รอส่ง`, `ส่งแล้ว`, `รับแล้ว`, `ยกเลิก`, plus `ทั้งหมด` as a filter value). Colors for each status live in `config/statusColors.js`; filtering logic is in `Pages/PlanOrders.jsx`. Date formatting helpers are in `utils/dateUtils.js`.
