# StudyCorner — Product Spec

## 1. Overview

StudyCorner is a personal, offline-first study hub for Android (iPhone later). It works
with any study material, and is designed with language learning especially in mind.
No language is hard-coded: a deck can optionally declare a language for each side, which
enables language features such as text-to-speech. Decks without languages work as plain
study decks.

Norwegian (Bokmål, `nb-NO`) is the first language the language features are built and
tested against. Other languages are added by extending the language list, not by
changing code paths.

Single user. The local database on the device is the source of truth and the app never
needs a connection to work. Optional cloud save and a web version are planned for later
(section 5); until then there is no account, no server and no network use. No analytics,
ever.

## 2. Tech stack

- React Native + Expo (latest stable SDK at scaffold time), TypeScript strict, Expo Router
- expo-sqlite for storage (plain SQL behind a repository layer, no ORM)
- ts-fsrs for spaced-repetition scheduling
- Jest (jest-expo) + React Native Testing Library; Maestro for end-to-end tests
- Development on a physical Android phone via Expo Go; Maestro runs against a debug
  build on an Android emulator

## 3. Phases

| Phase   | Content                                                                                                                            |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1 (MVP) | Decks, notes and cards, FSRS review, tags, paste import, due counts                                                                |
| 2       | Bottom menu, backup and restore, settings, streak, Spanish, study across decks, card search, reminder, CSV import, links           |
| 3       | Audio: device text-to-speech, your own audio clips on cards, listening on repeat                                                   |
| 4       | Quizzes, including listening quizzes                                                                                               |
| 5       | Phrases and hands-free listening playlists                                                                                         |
| Later   | Optional cloud save, web version, iPhone release, full statistics, share-a-link-into-app                                           |

Phase 1 is done and Phase 2 is the current phase. Only the current phase is built. Later phases are described so the data model leaves room.

## 4. Phase 1 (MVP)

### 4.1 Concepts

- **Deck**: named collection with optional front and back language fields (BCP 47 tags, nullable in the data model) and a new-cards-per-batch soft limit (fixed at 10 for now; stored per deck, not shown or editable in the MVP). New decks default to **None** (`null`) for both languages; the deck form offers **None** alongside the listed languages (e.g., Norwegian (Bokmål), English), and both can be changed in deck settings.
- **Note**: what the user types. Fields: front (required), back (required), example (optional), note (optional), tags (zero or more).
- **Card**: what gets scheduled. Every note always produces two cards, forward (front → back) and reverse (back → front), each with its own FSRS state.
- **Tag**: free-form label on a note, shared across decks. A tag is a single word (no spaces) and is matched case-insensitively.

### 4.2 Screens

- **Home**: list of decks with due and new counts, add deck.
- **Deck**: the flashcard view (a placeholder until Review lands); an empty deck offers Add cards and paste import.
  The deck's ⋯ menu (also on its Home row) holds Add cards, Cards, deck settings (name, languages), and delete deck with confirmation.
- **Cards**: the deck's notes with a tag filter; each can be edited or deleted.
- **Note editor**: create, edit and delete a note. The UI calls a note a "card" (one card is studied both ways). Creating a deck opens the editor straight away, and it stays open after each save so several cards can be added in a row. A Deck picker at the top (hidden when there is only one deck) starts on the deck the editor was opened from and keeps its choice between saves. Moving a note to another deck, like any edit, keeps scheduling history. Deleting removes both cards and their review logs, after confirmation.
- **Review**: shows the prompt, tap to reveal the answer, then Again / Hard / Good / Easy, each labelled with its next interval. Example and note appear on the answer side. Ends with a short session summary; if the deck still has eligible new cards waiting, the summary includes a **Study more** button that serves the next batch of up to 10 new cards.

There is no settings screen in the MVP. The theme follows the phone's light or dark setting.

### 4.3 Review rules

- A session is per deck. Queue order: due cards (oldest due first), then new cards up to the deck's new-cards-per-batch soft limit (fixed at 10). There is no cap on due reviews.
- The new-cards-per-batch soft limit counts cards, not notes.
- The two cards of one note are not introduced as new on the same local calendar day (including across **Study more** batches).
- Once the current queue is finished, **Study more** adds another batch of up to 10 eligible new cards within the same session.
- **Practice all** goes through every card in a deck in random order, with a single Next button instead of ratings; it does not change scheduling or review logs. It is offered on the caught-up screen and the session summary (with "Doesn't affect your schedule"), and in the deck's ⋯ menu whenever the deck has cards; never on an empty deck or in place of a pending review. Its label is "Practice all" while cards are waiting for review and "Practice this deck" once nothing is left to review.
- **Reset progress** in a deck's ⋯ menu (after a confirmation) makes every card in the deck new again and deletes its review history. Notes, cards and tags stay.
- Only a card graded Again comes back later in the same session. Hard, Good and Easy move on, even when the next interval is short; such a card is reviewed once it is due.
- Tapping a deck opens its review session. Home shows each deck's due count and the size of its next new batch.
- Scheduling uses ts-fsrs defaults (desired retention 0.9). Every grade stores the updated card state and a review log row in one transaction.

### 4.4 Paste import

- The deck screen opens a free-text box where the user pastes or types rows in CSV format, one note per line. No file is involved.
- Columns in fixed order: front, back, then optional example, note and tags (tags separated by spaces). A first row that names the columns (`front`, `back`, …) is treated as a header and skipped.
- The delimiter is auto-detected (tab, semicolon, comma or pipe) and can be changed in the preview. A field wrapped in double quotes may contain the delimiter.
- A preview shows rows to add, duplicates to skip (same front and back already in the deck) and invalid rows (missing front or back) before the user confirms.
- The whole import is one transaction: all valid rows are added or none are.
- At most 2,000 rows per paste; longer input is rejected with a clear message.

### 4.5 MVP acceptance criteria

- Everything works in airplane mode.
- A note created by hand or by paste import yields two independently scheduled cards.
- Grading a card changes its due date according to ts-fsrs and survives an app restart.
- Home counts match the database after reviews, edits and deletes.
- Tags added by hand or by paste import can be used to filter a deck's notes.
- Accented characters and non-Latin scripts round-trip through entry, paste import and display.
- A deck with no languages set is fully usable.
- Light and dark themes both render every screen legibly.

## 5. Phase 2 and later (outline)

**Phase 2 — Safety and convenience.** Built in this order, one PR each:

1. **Backup and restore, in the new Nook tab.** The bottom menu arrives with this first view.
   - _Bottom menu_: tabs at the bottom of the main screens, starting with **Decks** (the Home
     screen) and **Nook** (the mascot and Settings). Each other tab is added together with its
     feature, never as an empty screen; the final order is Decks, Study, Quizzes, Links, Nook.
     The menu is hidden during a review session and in forms.
   - _Back up_ is manual. It writes all data to one JSON file with a format version and a
     date in its name, and opens the system share sheet. Settings shows when the last
     backup was made. The file is not encrypted, and Settings says so.
   - _Restore_ lets the user pick a file. The whole file is validated before anything
     changes, then a preview shows what it holds and the user chooses **Merge** or
     **Replace everything**, and confirms. Either one runs in a single transaction, so a
     failure leaves the current data as it was.
   - _Replace everything_ leaves exactly what is in the file.
   - _Merge_ keeps decks, notes and cards found in only one place. Where the same item (same
     id) is in both, the newest change wins, and a tie keeps the app's version. A note's text
     and tags are decided separately from each card's study progress. Review logs are
     combined without repeats, and tags are matched by name. A note from the file with the
     same front and back as a different note in the same deck is skipped. Deletions are not
     tracked, so merging brings back items deleted after the backup was made; the preview
     shows how many cards will be added and updated.
2. **Theme and new cards per batch.** Settings gets a theme override (system / light / dark).
   The number of new cards per batch (1 to 100) can be changed when editing a deck. It is not
   shown when adding one, and has no app-wide default: every new deck starts at 10. If the user gets through a full batch of new cards quickly (6 seconds or less
   per card on average, and no Again) and more new cards are waiting, the session summary
   mentions that the batch size can be raised in the deck's settings. The timing is not stored.
3. **Day streak on Home.** Consecutive local calendar days on which at least one card was
   reviewed or practised with Practice all. Study days are stored on their own, starting from
   the days in the existing review logs, so resetting or deleting a deck does not change the
   streak. Backups include them, and Merge combines them.
4. **Spanish** in the deck language list. Other languages are added later in the same way.
5. **Study tab.** One review session with the due cards of several decks, oldest due first. It
   serves no new cards; those start from their own deck. Languages are never mixed: decks are
   grouped by their pair of languages, whichever side each is on, and decks with no language
   form their own group. If one group has due cards the session starts straight away; if several
   do, the user first picks one from a list with the due count of each.
6. **Card search.** Text search across the cards of all decks, opened from Home.
7. **Daily reminder.** An optional local notification, off by default, at a time chosen in
   Settings and sent only if cards are due. It may arrive a little late, because the app does
   not ask for Android's exact alarm permission.
8. **CSV file import**, reusing the paste-import parser.
9. **Links tab.** Saved links with a title, URL, optional note and tags, which can be added,
   edited and deleted. A link opens in the phone's browser. Backups include links.

**Phase 3 — Audio.** A speak button and optional auto-play on cards using device
text-to-speech for any side whose deck language is set, with a clear message if the voice
is not installed. Norwegian (`nb-NO`) is the first voice supported and verified on a
real device.
The user's own audio clip (mp3/m4a) can be attached to either side of a note and takes
priority over text-to-speech. Clips are short, one per word or sentence, and are cut before
they are added; the app has no cutting tool. Audio-first cards: the prompt is audio only.
Listen on repeat: one card or a whole deck, while the app is open.
From this phase backups must include the audio clips, so the backup format gets a new version
that can still read older files.

**Phase 4 — Quizzes.** Built from a deck. Listening quizzes use a card's own clip, or
text-to-speech when it has none:

- _Hear it, pick the right translation_, with the wrong answers taken from the same deck.
- _Hear it, type it_: checks the spelling against the card's text, lenient on case and
  punctuation but not on letters such as æ, ø and å.
- _See it, say it_: the user says the word aloud, hears the correct audio and marks
  themselves. The app does not record or judge pronunciation.

Text quizzes: multiple choice (wrong answers from the same deck), type the answer, matching
pairs. Quizzes keep their own scores and never change FSRS scheduling.

**Phase 5 — Phrases.** Phrases (text, translation, optional audio) grouped into playlists.
Hands-free player: phrase audio, pause, translation, with repeat and adjustable
pause length. Any phrase can be converted into a note, and quizzes can also be built from a
playlist. Background playback will likely need a development build instead of Expo Go.

**Later — Cloud save and web.** Both are optional and off by default; the app stays fully
usable offline without them.

- _Cloud save_ comes in two steps. First, saving the Phase 2 backup file to a cloud
  location and restoring from it. Second, real sync between devices, which adds deletion
  tracking by migration and a rule for conflicting edits.
- _Web version_ is the same Expo codebase built for the browser. A browser has its own
  separate storage, so the web version is mainly useful once cloud save exists.
- The service behind cloud save (own backend or a hosted one) is not decided yet.

To keep both possible, phases 1–5 follow these constraints:

- IDs are UUIDs generated on the device, never auto-increment numbers.
- Every table whose rows can change carries `updated_at`; `review_logs` is append-only.
- All storage access goes through the repository layer, and domain logic has no platform
  imports, so storage can be swapped or shared with a web build.
- Prefer Expo modules that also support web. A feature that needs an Android-only API is
  isolated behind a small interface so the web build can replace or hide it.

## 6. Data model (Phase 1)

IDs are UUID strings. Timestamps are integer epoch milliseconds in UTC.

- `decks`: id, name, front_lang (nullable), back_lang (nullable), new_per_day, created_at,
  updated_at
- `notes`: id, deck_id, front, back, example, note, created_at, updated_at
- `cards`: id, note_id, direction (`forward` | `reverse`), due, updated_at, plus the
  ts-fsrs card state fields as the library returns them
- `review_logs`: id, card_id, rating, reviewed_at, plus the ts-fsrs log fields
- `tags`: id, name (unique, case-insensitive)
- `note_tags`: note_id, tag_id

Schema changes are numbered migrations tracked with `PRAGMA user_version`. Later phases
add tables (settings, media, phrases, playlists, quiz results, links) without
reshaping these.

## 7. Non-goals

Multiple users or shared decks, Anki `.apkg` import, voice recording, nested decks,
structured grammar fields, bundled starter content, quizzes that affect scheduling.

## 8. Privacy and logging

No network requests in phases 1–5. Cloud save, when added, is opt-in and sends data only
to the service the user chose. Logs never contain card text, pasted or imported content, raw database
rows or raw exception payloads. A backup file leaves the app only when the user shares it.
