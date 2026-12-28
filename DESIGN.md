# Design: West End Cinema Monograph

## Character
A filmic, color-rich darkroom and West End theatre monograph inspired by A24 and MUBI editorial showcases and drawn directly from the actor's photography: deep obsidian screen darkness, botanical emerald forest, West End velvet crimson, warm terracotta suede, burnished champagne gold, and high-contrast parchment reading bands. Every route opens on a full-viewport (`100svh`) frame over a **non-scrollable fixed photographic backdrop** while translucent frosted-glass panels, saturated emerald/crimson chapters, and warm parchment editorial bands glide smoothly over it.

## Palette
Every text pairing targets at least 4.5:1 contrast.

| Token | Value | Use |
| --- | --- | --- |
| `--obsidian` | `#0D110F` | Primary cinema ground, deep band surface, header scrolled state |
| `--obsidian-2` | `#151C18` | Elevated dark panels, chat workspace cards, subtle surfaces |
| `--obsidian-glass` | `rgba(13, 17, 15, 0.80)` | Frosted translucent glass bands revealing the fixed stage behind |
| `--forest` | `#172B21` | Botanical emerald dark bands, membership card base, primary dark accent |
| `--forest-2` | `#213B2E` | Emerald gradient highlight & subtle interactive states |
| `--crimson` | `#781720` | West End velvet curtain accent (badges, marquee accent, highlights) |
| `--crimson-deep` | `#4E1017` | Rich crimson editorial band gradient start |
| `--crimson-bright` | `#A8232F` | Active crimson border/hover edge and emphasis |
| `--rust` | `#B5472E` | Terracotta filmic accent echoing the London lounge sitting |
| `--gold` | `#D6AD66` | Burnished champagne gold on dark grounds (>7.5:1 on obsidian) |
| `--gold-ink` | `#7D5B22` | Accessible gold/bronze text on light parchment (>5.2:1 on parchment) |
| `--parchment` | `#F3ECE0` | Warm editorial paper band for biography and correspondence |
| `--parchment-2` | `#E7DEC9` | Subtle secondary tint on parchment surfaces |
| `--ink` | `#14110E` | Primary text on parchment grounds |
| `--stone` | `#B8AD9D` | Secondary/muted text on obsidian & forest grounds (>7:1) |
| `--muted` | `#584F45` | Secondary/muted text on parchment grounds (>7:1) |

## Type
Self-hosted via Fontsource (`BaseLayout.astro`), keeping CSP tight:
- **Display Hero & Headings:** `Cormorant Garamond` (weights 300, 400, normal & italic) — tall, classical British monograph elegance. Hero titles sit compactly in a lower-third cinema lockup (`clamp(2.75rem, 6.2vw, 5.4rem)`) so the full-bleed portrait stays unobstructed; section headings stay restrained (`clamp(1.75rem, 3.4vw, 2.75rem)`).
- **Poetic Cinema Accent:** `Instrument Serif` (400, normal & italic) — italic emphasis inside hero titles, pull quotes, and filmic chapter markers.
- **UI, Credits & Body:** `Manrope` (400, 500, 600) — crisp modern legibility with tabular numerals for film frame codes, years, and membership card numbers (`CM XXXXXX`).

## Layout
- **Fixed Non-Scrollable Stage (`.fixed-stage`):** `position: fixed; inset: 0; z-index: 0; height: 100lvh; pointer-events: none;`. Renders each page's dedicated high-resolution photograph edge-to-edge (100% full-bleed on desktop and mobile, with per-viewport focal positions `--stage-pos-desktop` / `--stage-pos-mobile`, optional `backdropDesktop`, and optional `backdropVideo` slot). Softens the raw photograph with a **subtle, uniform full-bleed color grade** (`.fixed-stage-tint` keyed to `forest`, `crimson`, `terracotta`, `gold`, or `noir` — no half-color split), tactile **35mm film grain** (`.fixed-stage-grain` + global `.film-grain`), and a neutral lower-third legibility scrim.
- **Full-Viewport Hero (`PageHero.astro`):** `min-height: 100svh` transparent frame with delicate champagne corner aperture ticks, clean unnumbered label metadata, a **bottom-anchored lower-third grid** (left kicker + `<h1>`, right gold rule + lede + CTAs — keeping the upper ~70% open for the photograph), and an animated bottom-right scroll cue.
- **Curtain Bands (`.curtain-band`):** Flow above the fixed stage (`position: relative; z-index: 2;`), alternating:
  - `.band--glass` (frosted translucent obsidian revealing backdrop glow)
  - `.band--obsidian` (solid cinema dark)
  - `.band--forest` (deep botanical emerald gradient)
  - `.band--crimson` (deep West End velvet crimson gradient)
  - `.band--parchment` (warm high-contrast editorial paper)
  - `.band--aperture` (open parallax window revealing the fixed backdrop behind a floating frosted card)
- **Single-Image Footer:** One atmospheric twilight plate (`work-my-oxford-year.jpg`) under a deep forest-to-obsidian gradient scrim. Never a slideshow.
- **Multi-Page Structure:** Every primary nav item remains its own dedicated route (`/`, `/about`, `/work`, `/work/[slug]`, `/gallery`, `/press`, `/club`, `/club/join`, `/club/room`, `/club/room/chat`, `/contact`, `/admin`, `/privacy`, `/terms`, `/404`).

## Motion
Centralized in `src/scripts/motion.ts` and progressively enhanced under `.js.reveal-ready` (so non-JS and `prefers-reduced-motion: reduce` always see everything cleanly):
- **Hero Masked Rise:** On load, hero title lines rise smoothly with slight stagger (`750ms`, `cubic-bezier(0.22, 1, 0.36, 1)`).
- **Scroll-Linked Stage Drift:** Passive RAF-throttled scroll handler sets `--scroll-progress` (top gold hairline) and `--hero-progress` (`0..1` over the first viewport) to subtly zoom the fixed photograph (`1.01 → 1.07`) and deepen its veil as content glides over it.
- **Scroll Reveals (`IntersectionObserver`):**
  - `[data-reveal="up"]`: gentle translateY + opacity fade (`650ms`)
  - `[data-reveal="curtain"]`: cinematic `clip-path: inset(0 0 18% 0)` reveal with subtle image settle (`scale 1.06 → 1`)
  - `[data-reveal="rule"]`: horizontal champagne rule draw (`scaleX(0) → scaleX(1)`)
  - `[data-reveal-stagger]`: direct children staggered by `70ms`
- **Parallax Plates (`[data-parallax]`):** Subtle vertical drift tied to viewport position on desktop.
- **3D Foil Tilt (`.member-card`):** Pointer-tracked specular sheen (`--mx`, `--my`) and gentle tilt on fine-pointer desktops.
- **No Custom Cursors.**

## Asset Notes & Differences
- **No video files in workspace:** `src/assets/` contains 20 `.jpg` stills and zero `.mp4`/`.webm` files. The `BaseLayout` component includes optional `backdropVideo` support so dropping optimized `.mp4` reels into `public/video/` later activates seamlessly. In the meantime, 35mm grain, slow Ken Burns drift, and scroll-linked parallax deliver filmic motion.
- **Excluded low-res image:** `gallery-03.jpg` (`235×353`) is intentionally unused across the entire site.
- **Modest-size image:** `gallery-12.jpg` (`538×679`) is used only inside modest-width frames/masonry tiles, never as a full-screen hero backdrop.
- **Backend preserved + Local Preview Mode:** Live Firebase Auth and Firestore integration (`/club/join`, `/club/room`, `/club/room/chat`, `/admin`) is preserved intact, with a clearly badged in-memory **Local Preview Mode** toggle so the upgraded Members' Room and multi-room Chat Salon can be explored immediately on localhost without needing Firebase sign-in.
