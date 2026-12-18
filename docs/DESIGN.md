# DESIGN.md

StudyCorner is a calm, cozy, warm-toned language study app.
Keep screens minimal and uncluttered with generous whitespace, flat cards, thin borders, and no decorative noise during study.

## Mascot

- A simple, round, fluffy white bird with tiny black eyes, a small dark beak, soft grey-brown wing tip, and a knitted caramel scarf, perched on stacked books beside a steaming mug.
- Flat hand-drawn illustration with gentle ink outlines. No musical notes, chirping effects, or heavy textures.
- Show only on the Welcome screen, Empty States, the small Decks header avatar, and the Nook/Profile screen (`Min Krok`). Keep Study, Quiz, New Card, and Links screens free of the mascot.

## Theme Tokens (`src/ui/theme.ts`)

Never hard-code hex values in components. Follow the system theme by default with a `System / Light / Dark` setting.

| Token          | Light     | Dark      | Usage                                |
| -------------- | --------- | --------- | ------------------------------------ |
| `bg`           | `#FAF6F0` | `#1C1917` | Screen background                    |
| `surface`      | `#FFFFFF` | `#292524` | Cards, inputs, bottom tab bar        |
| `surfaceMuted` | `#F2EBE1` | `#332E2B` | Progress tracks, inactive chips      |
| `border`       | `#E3D8CA` | `#443D38` | 1px card and button borders          |
| `text`         | `#2C221E` | `#F5EFE8` | Primary text                         |
| `textMuted`    | `#7A6B5D` | `#B5A698` | Secondary labels and hints           |
| `accent`       | `#C88A55` | `#DCA06B` | Streaks, progress bars, active chips |
| `accentStrong` | `#3E2F26` | `#EFE6DC` | Primary actions, active tab          |

### FSRS Rating Buttons

Muted colors, always paired with a text label and next interval (`+1m`, `+12h`, `+3d`, `+6d`).

| Rating | Light (BG / Border)   | Dark (BG / Border)    |
| ------ | --------------------- | --------------------- |
| Again  | `#F7E3E0` / `#C97B72` | `#462624` / `#C97B72` |
| Hard   | `#F9ECD6` / `#D19D52` | `#42321E` / `#D19D52` |
| Good   | `#E2EEE2` / `#6F9B6E` | `#233724` / `#6F9B6E` |
| Easy   | `#E2E9F2` / `#6C89AE` | `#222E3E` / `#6C89AE` |

## Layout & Navigation

- **Typography:** System sans-serif. Large centered flashcard text (`26–30px`); body text `15–16px`.
- **Cards:** `16px` radius (`20px` for flashcards), `1px` `border`, flat or minimal shadow, `16–20px` padding.
- **Buttons:** Pill or `14px` radius with clear pressed states.
- **Audio Player:** Minimal inline waveform bar with a play/pause button on audio cards.
- **Bottom Tabs:** 5 line icons with short labels — **Decks**, **Study**, **Quizzes**, **Links**, **Nook**.

## Visual Reference

See `docs/design/theme-preview.jpeg` for the overall mood, spacing, and balance of
light and dark modes. Treat the tokens and rules below as the source of truth—ignore
any placeholder text or small typos in the mockup image.

## Accessibility (Required Everywhere)

- **Touch targets:** At least `44 × 44 pt` (iOS) / `48 × 48 dp` (Android).
- **Contrast:** At least `4.5:1` for normal text and `3:1` for large text and UI borders in light and dark mode.
- **Not color alone:** Always pair status/rating colors with text labels, icons, or checkmarks.
- **Screen readers:** Provide `accessibilityLabel`, `accessibilityRole`, `accessibilityState`, and `accessibilityHint` where needed.
- **Font scaling:** Keep `allowFontScaling` enabled; avoid fixed-height containers that clip enlarged text.
- **Motion:** Respect `AccessibilityInfo.isReduceMotionEnabled` (use an instant or fade transition for card flips).
- **Decorative images:** Set `accessible={false}` / `importantForAccessibility="no"` on the mascot and decorative icons.
- **Errors & feedback:** Show plain-language inline errors and announce important state changes (saved, failed, quiz result).
