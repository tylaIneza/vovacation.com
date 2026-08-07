# Accessibility (Section 17)

A full-codebase WCAG 2.2 AA audit was run across layout/landmarks, keyboard
navigation, ARIA labeling, images, forms, focus visibility, heading
structure, color contrast, and modal/dialog behavior. Most of the app
already scores well — shadcn/ui components built on radix-ui (`Dialog`,
`AlertDialog`, `Select`, `Switch`, `DropdownMenu`, ...) come with focus
trapping, keyboard support, and correct ARIA roles out of the box, and
`<MotionConfig reducedMotion="user">` (`src/components/providers.tsx`)
already makes every Framer Motion animation in the app respect
`prefers-reduced-motion` globally. This section covers what the audit
actually found and fixed.

## Fixed

- **Skip link** (WCAG 2.4.1 Bypass Blocks) — a "Skip to main content" link,
  visually hidden until focused, added to the root layout
  (`src/app/layout.tsx`). Every top-level layout gives its content region
  the matching `id="main-content"`: `(marketing)/layout.tsx`,
  `partner/(public)/layout.tsx`, `DashboardShell` (shared by
  `admin/layout.tsx` and `partner/dashboard/layout.tsx`), and the auth
  flow's `AuthShell`.
- **Unlabeled icon-only controls** (SC 4.1.2 Name, Role, Value) —
  `property-row-actions.tsx`'s row-actions trigger and
  `property-gallery.tsx`'s lightbox close button had icon-only `<Button>`s
  with no `aria-label`; both fixed.
- **Unlabeled form inputs** (SC 1.3.1 / 4.1.2) — `newsletter.tsx`'s email
  input and `booking-history.tsx`'s search input only had a `placeholder`
  (which disappears once typed, and isn't reliably exposed as a name by
  every screen reader); both got an `aria-label`. `referral-link-card.tsx`'s
  readonly URL input now uses `aria-labelledby` pointing at its existing
  adjacent label text instead of no programmatic association at all.
- **Invisible-on-focus controls** (SC 2.4.7 Focus Visible) — the four
  image-manager components (`partner`/`admin` × property-photo/room-photo)
  reveal their cover/delete/reorder buttons via `opacity-0
  group-hover:opacity-100`, which never fires for keyboard users tabbing to
  those buttons without a mouse hover. Added the matching
  `group-focus-within:opacity-100` (`image-manager.tsx` ×2,
  `room-image-manager.tsx` ×2).
- **Hand-rolled modal without focus trap or Escape** (SC 2.1.2 No Keyboard
  Trap / 4.1.2) — `review-gallery.tsx`'s photo lightbox was a raw
  `fixed inset-0` overlay with click-outside-to-close only; refactored to
  use the same shared `Dialog` primitive `property-gallery.tsx`'s lightbox
  already correctly uses, which gets focus trapping and Escape-to-close
  from Radix for free.
- **Sidebar nav landmarks** (minor, SC 1.3.1 polish) — `admin-nav.tsx`,
  `dashboard-nav.tsx`, `partner-nav.tsx` each got an `aria-label` on their
  `<nav>` (only one is ever in the accessibility tree at a time per
  breakpoint, so this wasn't a real ambiguity, just a small improvement).

## Known gap: header gradient contrast

`src/components/layout/header.tsx`'s background is a diagonal brand
gradient (`#086a93` → `#71ccf3`). White nav text and the "Sign in" button
sit on top of it with a drop-shadow for legibility. The drop-shadow
provides real, meaningful legibility in practice, but WCAG's SC 1.4.3
contrast formula doesn't credit text-shadow — measured against the
gradient's lighter stops alone, contrast falls as low as ~1.8:1 against
the required 4.5:1 for this text size. The shadow was strengthened
(`docs/Accessibility.md` — see `header.tsx`'s `drop-shadow-[0_1px_3px_...]`)
as a safe, immediate improvement.

Fully closing this gap requires either darkening the gradient's lighter
stops or adding a scrim, both of which are visible brand/visual changes —
deliberately not made unilaterally here per this project's "do not
redesign existing UI" constraint. Flagged as a follow-up requiring design
sign-off rather than guessed at.

## Verified clean (no changes needed)

- **Landmarks**: `<header>`/`<nav>`/`<main>`/`<footer>` used correctly
  throughout; existing `<nav>`s that could collide already carry
  `aria-label` (pagination, breadcrumbs).
- **Images**: property/avatar/review images all have meaningful `alt`
  text; the only `alt=""` usages are genuinely decorative hero backgrounds
  behind headline text.
- **Custom clickable elements**: no bare `<div onClick>`/`<span onClick>`
  without a `role="button"` + keyboard handler — every interactive element
  resolves to a real `<button>`/`<Link>`.
- **Heading hierarchy**: spot-checked across the homepage, hotel detail,
  search, and admin dashboard — every page has exactly one `<h1>` with no
  skipped levels underneath it.
- **Color contrast (everywhere else)**: `muted-foreground` on
  `background`/`card` and body text both measure well above 4.5:1 in both
  themes.
