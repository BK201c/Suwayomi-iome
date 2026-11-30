# Suwayomi-iome Agent Rules

## iPhone / iOS PWA Adaptation Guardrails (Baseline: iPhone 17 Pro Max)

The app uses `viewport-fit=cover` and `apple-mobile-web-app-status-bar-style="black-translucent"`. On iPhone 17 Pro Max in PWA standalone mode, `env(safe-area-inset-top)` (~59–62px for the Dynamic Island) is taller than a standard `52px` (`h-13`) bar. Follow these invariants on every UI/CSS change:

1. **Never combine fixed height with safe-area padding on the same element**
   - Do **not** put `h-12` / `h-13` / `h-14` on the same element as `pt-[env(safe-area-inset-top...)]` or `pb-[env(safe-area-inset-bottom...)]` (with `border-box`, the inset eats into or exceeds the fixed height).
   - Always put `pt-[env(safe-area-inset-top,0px)]` (or `pb-[env(safe-area-inset-bottom,0px)]`) on the outer `<header>` / `<nav>` bar, and put `h-13` / `h-14` on an inner row container.
   - For auto-hiding `fixed` headers (e.g. Reader HUD), omit fixed `h-*` and use `pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5`.

2. **Bottom safe-area clearance & scroll padding**
   - Fixed bottom bars, floating action bars, toast hosts, and `BottomSheet` scroll areas must offset by `env(safe-area-inset-bottom, 0px)`.
   - Keep `html` `scroll-padding-top` and `scroll-padding-bottom` in `src/index.css` >= the sticky header / bottom bar height plus `env(safe-area-inset-*, 0px)`.

3. **Prevent iOS input auto-zoom**
   - Keep `input` (excluding `checkbox`, `radio`, `range`), `select`, and `textarea` font size `>= 16px` (`text-base sm:text-sm` or `max(1rem, 16px)` under `@media (pointer: coarse)`).

4. **Dynamic viewport & touch ergonomics**
   - Use `dvh` (`min-h-dvh`, `max-h-[88dvh]`) instead of `vh`.
   - Use native `<dialog>` (`showModal()`) with `overscroll-behavior: contain` instead of mutating `html`/`body` overflow.
   - Keep interactive controls comfortably tappable on touch devices (`>= 44×44px` hit target or adequate padding) and verify with `npm run build` after UI edits.
