# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm start          # Start Expo dev server
npm run ios        # Run on iOS simulator
npm run android    # Run on Android emulator
npm run web        # Run in browser
npm run lint       # Run ESLint via Expo
npm run reset-project  # Reset to blank project (moves starter to app-example/)
```

There is no test runner configured.

## Architecture

**Expo SDK 56 / React Native 0.85 / React 19** app with file-based routing (Expo Router). Runs on iOS, Android, and web from a single codebase.

### Directory layout

```
src/
  app/           # File-based routes (Expo Router) — screens live here
  components/    # Reusable UI; platform variants use .web.tsx suffix
  constants/     # theme.ts — single source for colors, spacing, typography
  hooks/         # use-theme, use-color-scheme (+ .web.ts variant)
assets/          # Images, tab icons, app icons
```

### Key patterns

**Path aliases**: `@/*` resolves to `./src/*` and `@/assets/*` to `./assets/*`.

**Cross-platform variants**: Files ending in `.web.tsx` / `.web.ts` are used automatically on web instead of their base counterparts (e.g., `app-tabs.web.tsx` replaces `app-tabs.tsx` on web). Always check for an existing platform variant before editing.

**Theme system**: All colors, spacing, and fonts come from `src/constants/theme.ts`. Consume via `use-theme` hook — never hardcode values.

**Routing**: Screens are files inside `src/app/`. The root `_layout.tsx` wraps the app with the theme provider, animated splash overlay, and tab navigation. `typedRoutes: true` is enabled, so route paths are type-checked.

**React Compiler**: `reactCompiler: true` is enabled in `app.json`. Avoid manual `useMemo`/`useCallback` unless you have a measured reason — the compiler handles most memoization.