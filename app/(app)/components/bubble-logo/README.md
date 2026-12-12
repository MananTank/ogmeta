## Homepage logo

Chosen from `/proto/logo`: Bubble. Keep the floating “og” silhouette, translucent
centers, moving iridescent film and two small bubbles. Orb, Wrap, Puff and Foil
were the solid or wrapped alternatives. The earlier mascot designs were dropped
in favor of the letters alone.

`settings.ts` holds the approved defaults. To enable DialKit overrides locally,
set `NEXT_PUBLIC_BUBBLE_CONTROLS=true` in `.env.local` and restart `pnpm run dev`.
Remove the flag or set it to `false` to hide the panel and use the defaults.
Production ignores the flag and falls back to the static mark without WebGL 2.
