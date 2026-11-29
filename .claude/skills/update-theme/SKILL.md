---
name: update-theme
description: Apply a tweakcn theme to Focuslog's web app. Use when changing colors, fonts or the theme in apps/web/app/globals.css.
---

# Update the theme

The theme lives in `apps/web/app/globals.css` with a tweakcn-compatible structure (`:root`, `.dark`, `@theme inline`). Change it in the tweakcn editor and paste the CSS back.

Don't paste tweakcn's `layout.tsx` as is:

- Load only real Google Fonts with `next/font/google`. System fonts such as Times New Roman or Courier New stay CSS stacks.
- Give `weight` for single-weight fonts.
- Point `--font-sans` in both `:root` and `.dark` at the `next/font` variable.
- Keep the `ThemeProvider`.
