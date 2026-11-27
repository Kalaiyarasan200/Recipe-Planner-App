# 🍳 Recipe & Meal Planner App

A full-stack cross-platform **Android, iOS, and Web** application built with **React Native**, **Expo Router**, **TypeScript**, **Zustand**, and **Supabase**. Plan weekly meals, import recipes from any website, seed 94+ global dishes, and auto-generate smart grocery checklists that scale and merge ingredients automatically.

---

## 📋 Table of Contents

- [Project Overview & Features](#-project-overview--features)
- [Tech Stack & Architecture](#-tech-stack--architecture)
- [Project Structure](#-project-structure)
- [Environment Setup & Supabase Backend](#-environment-setup--supabase-backend)
- [How to Run in the Terminal](#-how-to-run-in-the-terminal)
- [How to Use on Web (Desktop & Mobile Browser)](#-how-to-use-on-web-desktop--mobile-browser)
- [How to Use on Mobile (Expo Go & Android APK)](#-how-to-use-on-mobile-expo-go--android-apk)
- [Building the Android APK (EAS Build)](#-building-the-android-apk-eas-build)
- [Deploying Web to Vercel](#-deploying-web-to-vercel)
- [Share Demo Link](#-share-demo-link)

---

## 🍽️ Project Overview & Features

1. **Authentication & Client Demo Mode**
   - Email & password sign-up/login backed by Supabase Auth with persistent sessions.
   - Automatic rate-limit fallback via the `signup-instant` Edge Function when Supabase's built-in email quota is exceeded.
   - One-tap **Try the demo** button (`demo@recipeplanner.app`) that loads pre-seeded recipes, a 7-day meal plan, and a sample grocery checklist, with a **Reset demo data** option in Profile.

2. **Home Dashboard (`Home`)**
   - Personalized greeting, quick actions, today's planned meals overview, and curated recipe highlights across Indian, Japanese, Chinese, Italian, German, USA, UK cuisines, plus desserts and fresh juices.

3. **Recipe Cookbook & Web Importer (`Recipes`)**
   - Responsive grid layout (2 columns on mobile, 3 on tablet, 4 on desktop) with search and tag filters.
   - Create, edit, and delete recipes with prep/cook times, servings, difficulty, ingredients, step-by-step instructions, and custom photos.
   - **Web Recipe Importer**: Paste any recipe website URL; the `import-recipe` Supabase Edge Function parses JSON-LD Schema.org / Open Graph metadata and extracts ingredients, steps, and photos.

4. **Weekly Meal Planner (`Planner`)**
   - 7-day strip (Monday–Sunday using timezone-safe `YYYY-MM-DD` local dates) with week navigation arrows, Today shortcut, and swipe left/right on mobile.
   - 4 meal slots per day (**Breakfast**, **Lunch**, **Dinner**, **Snack**) with servings steppers, quick view/replace/remove actions, and optimistic UI updates with error rollback.
   - One-click **Generate shopping list** directly from your weekly plan.

5. **Smart Shopping List (`Shopping`)**
   - Scales recipe ingredients by `(planned servings / recipe servings)`.
   - Normalizes units across mass (`g`, `kg`, `oz`, `lb`) and volume (`ml`, `l`, `tsp`, `tbsp`, `cup`, `fl_oz`) and merges singular/plural names (e.g., `onion` + `onions`).
   - Preserves manually added custom items (`is_custom`), groups items into collapsible categories (`produce`, `dairy`, `meat`, `pantry`, `frozen`, `other`), tracks progress (`X of Y items gathered`), and provides large tap targets for one-handed store use.

6. **Profile, Themes, Health & Sound Alerts (`Profile`)**
   - **System (Auto) / Light / Dark** theme switcher applied across all tabs and modals.
   - Avatar & gender selection (Male, Female, Non-binary), Country/Cuisine selector, Health & Sugar preferences, Spice Level & Ingredient Goals, and Body Condition / Calorie Target metrics.
   - **Notification Alert Sounds**: Synthesized Web Audio chimes (**Kitchen Bell**, **Dinner Chime**, **Gentle Harp**, **Timer Ping**) with live **Test Sound** playback for Daily Meal Prep Reminders and Weekly Meal Plan Suggestions.
   - **First-Time Guided Tour** (replayable anytime), **Offline Network Banner**, skeleton loaders, undo toasts, and global **ErrorBoundary**.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| **Framework** | Expo SDK 58 (`expo ~58.0.26`), React Native `0.88.1`, React `19.3.0` |
| **Routing** | `expo-router` (file-based navigation across Auth, Tabs, and Recipe routes) |
| **Language** | TypeScript (`~6.0.3`) |
| **State Management** | Zustand (`auth`, `theme`, `tour`, `toast`) |
| **Backend & Database** | Supabase PostgreSQL with Row Level Security (`profiles`, `recipes`, `recipe_ingredients`, `meal_plans`, `shopping_items`) |
| **Storage & Serverless** | Supabase Storage (`recipe-images` bucket) & Supabase Deno Edge Functions (`import-recipe`, `signup-instant`) |
| **Web Support** | `react-native-web`, Vercel SPA routing (`vercel.json`), platform fallbacks (`lib/storage.web.ts`, `lib/haptics.web.ts`) |

---

## 📁 Project Structure

```text
recipe-planner/
├── app/
│   ├── _layout.tsx               # Root Stack, Auth protection, ErrorBoundary, OfflineBanner, GuidedTour
│   ├── +html.tsx                 # Web HTML document shell (Expo Router SSR/hydration nodes)
│   ├── (auth)/
│   │   ├── login.tsx             # Login screen & "Try the demo" flow
│   │   └── signup.tsx            # New account registration screen
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Responsive navigation: Desktop Sidebar (>=800px) / Mobile Bottom Tabs
│   │   ├── index.tsx             # Home dashboard
│   │   ├── recipes.tsx           # Recipe discovery & cookbook grid
│   │   ├── planner.tsx           # 7-day weekly meal planner
│   │   ├── shopping.tsx          # Categorized grocery checklist
│   │   └── profile.tsx           # User profile, themes, health settings, & alert sounds
│   └── recipe/
│       ├── [id].tsx              # Recipe detail view & quick-assign to planner
│       ├── new.tsx               # Create recipe screen
│       ├── edit/[id].tsx         # Edit recipe screen
│       └── import.tsx            # Import recipe from website URL
├── components/                   # Button, Card, Chip, EmptyState, ErrorBoundary, GuidedTour, OfflineBanner, RecipeForm, Sidebar, Skeleton, ToastProvider
├── constants/theme.ts            # Light/Dark color palettes, spacing, borderRadius, typography, shadows
├── lib/
│   ├── supabase.ts               # Supabase client & env/config resolution
│   ├── db.ts                     # Recipe CRUD queries
│   ├── mealPlan.ts               # Weekly meal plan queries & optimistic helpers
│   ├── shoppingAlgo.ts           # Pure ingredient scaling, unit normalization & merging engine
│   ├── shoppingList.ts           # Shopping list Supabase sync & custom item management
│   ├── storage.ts / .web.ts      # Native ImagePicker + Web file input/canvas resize fallback
│   ├── haptics.ts / .web.ts      # Native Expo Haptics + Web no-op fallback
│   ├── soundAlerts.ts            # Synthesized Web Audio alert chimes
│   ├── importRecipe.ts           # Edge Function client & remote image transfer
│   ├── demoData.ts               # Demo account detection & reset helper
│   └── seedData.ts               # 94+ international recipes, desserts & fresh juices seeder
├── scripts/
│   └── test-shopping-list.mjs    # Automated unit tests for shopping list logic
├── store/                        # Zustand stores (auth.ts, theme.ts, tour.ts, toast.ts)
├── supabase/
│   ├── migrations/               # 001_init.sql & 002_shopping_custom.sql
│   ├── functions/                # import-recipe & signup-instant Edge Functions
│   └── seed/demo.sql             # Demo dataset SQL seed script
├── assets/                       # icon.png, adaptive-icon.png, splash.png, favicon.png
├── app.json                      # Expo app manifest, icons, splash & Android permissions
├── eas.json                      # EAS Build profiles (development, preview APK, production AAB)
├── vercel.json                   # Vercel SPA rewrites & caching configuration
└── package.json                  # Dependencies & npm scripts
```

---

## ⚙️ Environment Setup & Supabase Backend

### 1. Environment Variables (`.env`)

All client-accessible environment variables in Expo **must** start with `EXPO_PUBLIC_`:

| Variable | Description |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL (`https://<project-id>.supabase.co`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase public anonymous (`anon`) key |
| `EXPO_PUBLIC_DEMO_EMAIL` | Dedicated demo account email (default: `demo@recipeplanner.app`) |
| `EXPO_PUBLIC_DEMO_PASSWORD` | Dedicated demo account password |

1. Copy `.env.example` to `.env` inside `recipe-planner/`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your values from **Supabase Dashboard → Project Settings → API**.
3. Keep `.env` untracked (already in `.gitignore`).

### 2. Supabase Database & Auth Setup

1. Run the SQL migrations in **Supabase SQL Editor** in order:
   - `supabase/migrations/001_init.sql` (creates `profiles`, `recipes`, `recipe_ingredients`, `meal_plans`, `shopping_items`, RLS policies, triggers, and `recipe-images` storage bucket)
   - `supabase/migrations/002_shopping_custom.sql` (adds `is_custom` column to `shopping_items`)
2. *(Recommended for frictionless new user sign-ups)* In **Supabase Dashboard → Authentication → Sign In / Providers → Email**, turn **Confirm email** **OFF** so new sign-ups receive an active session immediately without hitting Supabase's 2 emails/hour built-in SMTP limit.
3. *(Optional)* Deploy the Edge Functions from `recipe-planner/`:
   ```bash
   npx supabase functions deploy import-recipe --no-verify-jwt
   npx supabase functions deploy signup-instant --no-verify-jwt
   ```

---

## 💻 How to Run in the Terminal

### Prerequisites
- **Node.js** `22+` and **npm**
- **Expo Go** app installed on your Android/iOS phone (for quick mobile testing), or **Android Studio Emulator** / **iOS Simulator**

### Terminal Commands

Open a terminal in the project folder and navigate into `recipe-planner`:

```bash
cd recipe-planner
npm install
```

#### 1. Start the Development Server (Menu for Web, Android, iOS, QR Code)
```bash
npx expo start
```
*(To clear Metro bundler cache when changing `.env` or HTML/config files: `npx expo start -c`)*

#### 2. Run Directly in Desktop Web Browser
```bash
npx expo start --web
# or
npm run web
```
Then open `http://localhost:8081` in Chrome, Edge, Firefox, or Safari.

#### 3. Run Directly on Android / iOS Emulator or Connected Device
```bash
npm run android
# or
npm run ios
```

#### 4. Run Tests, Type Checking & Linting
```bash
# TypeScript check (must pass with 0 errors)
npx tsc --noEmit

# Shopping list scaling, unit normalization & merging unit tests (6 cases)
npm test

# Recipe web parser offline test suite
npm run test:parser

# ESLint check
npm run lint
```

#### 5. Create Production Exports Locally
```bash
# Export static Web app to /dist
npx expo export --platform web

# Export Android Hermes bundle to /dist
npx expo export --platform android
```

---

## 🌐 How to Use on Web (Desktop & Mobile Browser)

1. **Open the App**: Launch `http://localhost:8081` locally or open your deployed Vercel URL.
2. **Sign In / Instant Demo**:
   - Click **Try the demo** to sign in immediately with pre-loaded recipes, a weekly plan, and a grocery list.
   - Or click **Sign up** to create your own account.
3. **Desktop Navigation (`>= 800px` wide)**:
   - Use the pinned left **Sidebar** to switch between **Home**, **Recipes**, **Planner**, **Shopping**, and **Profile** (the Shopping badge shows remaining ungathered items).
4. **Mobile Browser Navigation (`< 800px` wide)**:
   - The sidebar automatically switches to a mobile **Bottom Tab Bar**.
5. **Key Web Workflows**:
   - **Add / Import Recipes**: Click **+ New Recipe** to create a recipe and upload an image via your browser's file picker (`lib/storage.web.ts` resizes photos automatically via Canvas), or click **Import** to extract a recipe from any public recipe webpage URL.
   - **Plan Your Week**: Open **Planner**, select any day on the 7-day strip, and click **+ Add** inside Breakfast/Lunch/Dinner/Snack (displayed as a 2×2 grid on desktop) to assign recipes and adjust servings.
   - **Generate Groceries**: Click **Generate shopping list** on the Planner (or **Plan Sync** in **Shopping**), check off items, add custom items at the top, or collapse sections by grocery aisle.
   - **Customize Theme & Alert Sounds**: Open **Profile**, toggle **System / Light / Dark** theme, update dietary/country/health targets, and click **Test Sound** under Notifications & Reminders to preview synthesized chimes in your browser.
   - **Deep Links**: Refreshing directly on `/recipes`, `/planner`, `/shopping`, `/profile`, or `/recipe/<id>` works cleanly via `vercel.json` rewrites.

---

## 📱 How to Use on Mobile (Expo Go & Android APK)

### Option A: Test Live During Development (Expo Go)
1. Install **Expo Go** from Google Play Store (Android) or Apple App Store (iOS).
2. Run `npx expo start` in your terminal inside `recipe-planner/`.
3. Make sure your phone and computer are on the **same Wi-Fi network** (or use `npx expo start --tunnel` if on different networks).
4. Scan the terminal QR code with **Expo Go** (Android) or the **Camera app** (iOS).

### Option B: Install Standalone Android APK (No Computer Needed)
1. Download the `.apk` from your EAS build link or QR code on your Android phone.
2. Tap the downloaded `.apk` in Chrome Downloads or the **Files** app.
3. If prompted *"Allow from this source"* (Install unknown apps), enable it once for your browser/Files app, tap Back, and tap **Install**.
4. Tap **Open** (or tap the orange **Recipe Planner** cloche icon in your app drawer).

### Mobile-First Controls & Gestures
- **Guided Tour**: First-time logins launch a 4-step spotlight walkthrough (**Skip** or **Next**; replay anytime from **Profile → Replay Guided Tour**).
- **Swipe Weekly Planner**: Swipe left or right on the **Planner** screen to jump between previous and next weeks, or tap **Today** to snap back to today's schedule.
- **Native Photo Picker**: When creating/editing a recipe, tap the photo box to pick from your phone's photo gallery (compressed to max `1024px` width before upload).
- **In-Store Shopping Mode**: Large checkboxes, big tap targets, and haptic vibrations make checking off groceries effortless with one hand; checked items automatically sink to the bottom with strikethrough.
- **Offline Support**: Turning on Airplane Mode triggers the red offline status banner while keeping cached views stable without crashing.

---

## 📦 Building the Android APK (EAS Build)

Configure EAS environment variables once (or use the values defined in `eas.json`):

```bash
# Install EAS CLI globally (once)
npm install -g eas-cli

# Sign in to Expo
eas login

# Link project (once)
eas build:configure

# Add/override environment variables in EAS (optional if using eas.json env)
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://your-project-id.supabase.co" --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "your-anon-key" --environment preview --visibility plaintext

# Build installable Android APK (preview profile)
eas build --platform android --profile preview

# Build Play Store App Bundle (production profile)
eas build --platform android --profile production
```

---

## 🌍 Deploying Web to Vercel

The web build exports statically to `dist/` (`npx expo export --platform web`) with SPA routing configured in `vercel.json` so deep links like `/recipe/123` and `/recipes` reload cleanly without 404 errors.

1. Push your latest code (including `recipe-planner/vercel.json`) to GitHub.
2. Log in at [vercel.com](https://vercel.com) → **Add New… → Project** and select your GitHub repository.
3. Set **Root Directory** to `recipe-planner`.
4. Confirm **Framework Preset** is `Other`, **Build Command** is `npx expo export --platform web`, and **Output Directory** is `dist`.
5. Under **Environment Variables**, add:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - *(Optional)* `EXPO_PUBLIC_DEMO_EMAIL` & `EXPO_PUBLIC_DEMO_PASSWORD`
6. Click **Deploy**.

---

## 🔗 Share Demo Link

Use this template when sharing the app with clients or reviewers:

> - **Web App (Desktop & Mobile Browser)**: `https://recipe-planner-app-lemon.vercel.app`
> - **Android APK**: `https://expo.dev/accounts/kalaiyarasan-1184/projects/recipe-planner/builds/367357ee-8fde-41e9-b255-9000cb61ccb9`
> - **Instant Access**: Open the link and tap **Try the demo** on the login screen—no sign-up required. Browse pre-loaded international recipes, plan meals for the week, auto-generate a categorized shopping list, upload recipe photos, test reminder chimes, and toggle Light/Dark themes in **Profile**.
