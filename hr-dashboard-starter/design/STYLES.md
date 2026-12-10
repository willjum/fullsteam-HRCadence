# Styles — wiring the design foundation

All the CSS the app needs is here. It's **Tailwind v4** (not v3).

## Files
- `tailwind.css` — Tailwind v4 entry: `@import 'tailwindcss'` + `@source` glob + `tw-animate-css`.
- `theme.css` — shadcn/ui token layer (CSS vars + `@theme inline` + base typography). Uses Tailwind v4 syntax (`@custom-variant`, `@theme inline`, `@apply`).
- `fonts.css` — Google Fonts (Inter + Plus Jakarta Sans), scrollbar + placeholder styles.
- `index.css` — app-specific globals: the `color-scheme` rules keyed to `data-theme`
  (fixes the invisible-`<select>` Windows bug), keyframes, mention-token styles. It
  imports the three files above, so importing `index.css` once pulls in everything.
- `themes.ts` + `ThemeContext.tsx` — the JS theme token system consumed via `useTheme()`.

## Dependencies to install
- `tailwindcss@^4` and the Vite plugin `@tailwindcss/vite` (Tailwind v4 uses the Vite
  plugin, not a PostCSS config).
- `tw-animate-css` (imported by `tailwind.css`).
- shadcn/ui + `motion` + `lucide-react` (used by the components you'll build).

## Wire-up
1. Put these files under `src/styles/` (and `themes.ts`/`ThemeContext.tsx` under `src/app/theme/`).
2. In `vite.config.ts`, add the Tailwind v4 plugin: `import tailwindcss from '@tailwindcss/vite'` → `plugins: [react(), tailwindcss()]`.
3. Import the CSS once at app entry: `import './styles/index.css'` (it pulls in tailwind/theme/fonts).
4. Wrap the app in `<ThemeProvider>` (from `ThemeContext.tsx`); read colors via `const { theme } = useTheme()`.
5. Convention: Tailwind classes for layout, `theme.*` tokens (inline style) for color.

Note: `theme.css`/`fonts.css` carry some Purchasing-era defaults (e.g. dark placeholder
color). Harmless — the app's per-theme tokens + `index.css` `color-scheme` rules drive
the actual light/dark look. Tweak brand specifics later if desired.
