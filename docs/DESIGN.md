# DESIGN.md

StudyCorner is a calm, cozy, warm-toned language study app.
Keep screens minimal and uncluttered with generous whitespace, flat cards, thin borders, and no decorative noise during study.

## Mascot

- A simple, round, fluffy white bird with tiny black eyes, a small dark beak, soft grey-brown wing tip, and a knitted caramel scarf, perched on stacked books beside a steaming mug.
- Flat hand-drawn illustration with gentle ink outlines. No musical notes, chirping effects, or heavy textures.
- Show only on the Welcome screen, Empty States, the small Decks header avatar, and the Nook/Profile screen (`Min Krok`). The Welcome and Nook screens come in later phases; for Phase 1 see section 3 below. Keep Study, Quiz, New Card, and Links screens free of the mascot.

## Theme Tokens (`src/ui/theme.ts`)

Never hard-code hex values in components. The colour values are in section 2 of the
Phase 1 design system below; `surfaceMuted` (light `#F2EBE1`, dark `#332E2B`) is also
kept, for progress tracks and inactive chips. Phase 1 follows the system theme; a
`System / Light / Dark` setting comes in a later phase.

### FSRS Rating Buttons (later phase)

Phase 1 uses the single `danger`, `hard`, `good` and `easy` tokens from section 2. These
background and border pairs are a later refinement.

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
- **Bottom Tabs (from Phase 2):** line icons with short labels — **Decks**, **Study**, **Quizzes**, **Links**, **Nook**. Each tab appears once its feature exists; hide the tabs during review and in forms.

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

# StudyCorner — Design System (Phase 1 MVP)

## 1. Aesthetic & Principles

- **Mood:** Calm, uncluttered, cozy study nook (flat, minimal, warm neutral palette).
- **Language:** English-only UI for Phase 1. Use exact spec terminology: **Home**, **Deck**, **Note** (`front`, `back`, `example`, `note`, `tags`; shown to users as a "card": New card, Save card, Cards), **Card** (`forward` / `reverse`), **Review**, **Paste import**.
- **Theme:** Follows the device light/dark setting automatically (no theme toggle in Phase 1). Both themes must pass WCAG AA contrast for body text and controls.
- **Platform:** Android-first. Minimum touch target `48 × 48 dp` on every interactive control; respect Android safe areas, keyboard insets, and the hardware back button.

## 2. Color Tokens

| Token          | Light     | Dark      | Usage                                                    |
| -------------- | --------- | --------- | -------------------------------------------------------- |
| `bg`           | `#FAF6F0` | `#1C1816` | App & screen background                                  |
| `surface`      | `#FFFFFF` | `#26211E` | Cards, inputs, modals, bottom sheets                     |
| `border`       | `#E3D8CA` | `#3A322D` | Subtle 1px dividers and input outlines                   |
| `text`         | `#2C221E` | `#F5EFE8` | Primary headings, card prompts, button labels            |
| `textMuted`    | `#74665D` | `#B0A39A` | Subtitles, placeholders, secondary counts                |
| `accent`       | `#C88A55` | `#D49B6A` | Caramel highlight, active tag, progress accent           |
| `accentStrong` | `#3E2F26` | `#EFE6DC` | Primary action button fill                               |
| `danger`       | `#B05442` | `#D97967` | Terracotta — inline errors, destructive actions, `Again` |
| `hard`         | `#C88A55` | `#D49B6A` | Caramel — `Hard` rating                                  |
| `good`         | `#6C805D` | `#8EA47D` | Moss — `Good` rating, success toast                      |
| `easy`         | `#4E6B82` | `#7294AE` | Slate — `Easy` rating                                    |

- Light `danger` is `#B05442` rather than `#B85A48` so error text reaches 4.5:1 on `bg`.
- Never rely on color alone for meaning (pair rating buttons and error states with clear text labels).

## 3. Mascot Placement

Keep the bird illustration rare so active study screens stay focused:

1. **Launch splash screen:** Full illustration (bird, book, steaming mug) while SQLite loads.
2. **Home header (with decks):** Small circular bird avatar beside the `StudyCorner` title (`accessible={false}`).
3. **Home empty state (0 decks):** Full illustration above `"No decks yet"` and **Create your first deck**.
4. **Resting/completion moments:** Full illustration on the **Review** session summary and `"All caught up"` deck state.

Do **not** place the mascot inside `Note editor`, `Paste import`, `Deck settings`, `Create deck`, or active `Review` flashcards.

## 4. Navigation & Container Rules

- **Pushed screen:** `Deck`, `Review`.
- **Full-screen modal (`✕` top-left):** `Create deck`, `Note editor`, `Paste import` (anything with multi-field input and a keyboard).
- **Bottom sheet:** `Deck settings`, `Discard changes?` confirmation, `Delete` confirmations, tag/delimiter pickers.
- **No welcome/onboarding gate:** App always opens directly to `Home`.

## 5. Form UX & Flow Rules

- **Primary action placement:** Sticky bottom footer pinned above the keyboard (`minHeight: 48dp`). Top-left `✕` closes/cancels the modal.
- **Rapid note entry (`Note editor` — create mode):**
  - Tapping **Save card** saves the note (creating both forward and reverse cards), clears all fields, shows a brief `"Card saved"` toast, and refocuses **Front**. The editor opens right after **Create deck** and from **Add cards** in the deck's `⋯` menu.
  - Required fields show a red `*` after the label. **Front** and **Back** have a small pill with the deck's language next to the label (e.g. `Front * (Norwegian (Bokmål))`) and an example placeholder in that language (e.g. `e.g., god morgen`).
  - A **Deck** selector sits at the top, styled like the text fields (label above, `surface` box with `1px` `border`, ▼ on the right), and opens a bottom-sheet picker. It defaults to the deck the editor was opened from, stays selected after each save, is hidden when there is only one deck, and is not part of the Return/Next focus chain. In edit mode, changing it only moves the note; its cards and review history stay.
  - Tapping `✕` (or Android back) exits back to the **Deck** screen.
  - In **edit mode**, tapping **Save changes** closes the modal and returns to **Deck**.
- **Keyboard focus flow:** Return key moves `Front` → `Back` → `Example` → `Note` → `Tags`. Pressing **Done** on the last field dismisses the keyboard (never auto-saves).
- **Unsaved changes:** Tapping `✕` or pressing Android back with modified fields opens a **Discard changes?** bottom sheet (`Keep editing` / `Discard`). Blank or unchanged forms close immediately.
- **Validation & errors:**
  - Primary button stays disabled until all required fields have non-whitespace text.
  - Invalid values (e.g., spaces in a tag, >2,000 pasted rows) show a short inline message in `danger` directly beneath the field. No pop-up alerts.

## 6. Actions, Menus & Destructive Flows

- Place **Edit** and **Delete** inside a subtle `⋯` menu on decks and note rows rather than cluttering rows with extra icons.
- Always show a confirmation bottom sheet before deleting a deck or note (clearly stating that cards and review history will be removed).

## 7. Paste Import Flow (Two-Step Modal)

1. **Step 1 — Input:** Full-height multiline paste box (fixed column order hint: `front, back, example, note, tags`), inline error if input exceeds 2,000 rows, sticky **Preview** button at bottom.
2. **Step 2 — Preview:**
   - Delimiter selector chips (`Tab`, `;`, `,`, `|`) defaulting to auto-detected delimiter.
   - Summary counts: **To add**, **Duplicates** (skipped), **Invalid** (missing front/back).
   - Scrollable preview of parsed rows.
   - Sticky **Import X notes** button at bottom (disabled if 0 valid rows).

## 8. Review Screen

- Show prompt centered in a calm `surface` card (`border` 1px, radius `16px`).
- Tap anywhere on the card (or a clear **Show answer** button) to reveal the answer, `example`, and `note`.
- Show four equal rating buttons pinned at the bottom: **Again**, **Hard**, **Good**, **Easy**, each displaying its next ts-fsrs interval beneath the label.
- End the session with a quiet summary screen (cards reviewed, `"Back to deck"` button).

## 9. Accessibility

- All interactive elements meet `48 × 48 dp` minimum touch area.
- Inputs include explicit labels and `accessibilityLabel` (e.g., `"Front, required"`).
- Announce state changes to screen readers (e.g., `"Card saved"`, `"Deck created"`, `"Imported 12 notes"`).
- Decorative mascot images use `accessible={false}`.
