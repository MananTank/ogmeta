## Homepage logo

Chosen from `/proto/logo`: Bubble. Keep the floating “og” silhouette, translucent
centers, moving iridescent film and two small bubbles. Orb, Wrap, Puff and Foil
were the solid or wrapped alternatives. The earlier mascot designs were dropped
in favor of the letters alone.

`settings.ts` holds the approved defaults. To enable DialKit overrides locally,
set `NEXT_PUBLIC_BUBBLE_CONTROLS=true` in `.env.local` and restart `pnpm run dev`.
Remove the flag or set it to `false` to hide the panel and use the defaults.
Production ignores the flag and falls back to the SVG mark without WebGL 2.

## Entrance

Chosen from `/proto/entrance`: Blow. Over 1640ms the O inflates to 140%,
then shrinks as the g emerges from its right rim. Keep one soft rebound before
the idle float. Reveal the URL field at 960ms and the previews and footer at
1060ms, each over 420ms. Skip the entrance for reduced motion and `/branding`.

Bud was the starting point. Blow adds the anchored film and pinch-off that
make it feel like one bubble feeding the other. Spin, Ink, Dew, Zip, Tide,
Fold and Pop used different motion cues instead of that transfer.
