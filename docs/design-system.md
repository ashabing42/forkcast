# Forkcast design system

A sunny country kitchen on your phone: plain white pages, a blue gingham tablecloth strip, warm coral buttons and recipe cards that look handwritten. Simple, calm and easy to use with one hand while you cook or shop.

## Content fundamentals

- Talk like a friend in the kitchen. Short, plain sentences. "What's cooking?", "On the menu tonight", "No limes? Try one of these".
- Say what happens, then what it changes: "Swapped. Your list didn't change."
- Buttons are verbs: Start cooking, Make shopping list, Swap it in, Use lemons.
- Warnings say what to do: "Your spinach needs using by Sunday. Saturday still works."
- No jargon (never "sync", "ICS", "inventory"). It's a calendar link, your pantry, your list.
- Sentence case everywhere except the small uppercase section labels.

## Colour roles

| Role | Token | Used for |
| --- | --- | --- |
| Main | `coral` with `on-coral` text | Primary buttons, ticks, progress, picked chips (border), finished section tabs, the logo bowl |
| Outline | `deep-coral` | Secondary and small buttons, links, icon buttons |
| Picked / done | `coral-tint`, `coral-text` | Picked chips and options, "done" confirmations (Saved, Marked as cooked) |
| Accent | `blue`, `blue-tint` | Gingham, small info tags, the selected bottom tab, the current section tab |
| Important | `warn` on `warn-bg` | Reminders to do something, things that changed (Undo messages), problems |
| How-to | `on-note` on `note` | Sticky notes: how the app works and what's happening |
| Surfaces | `surface` (white), `card`, `card-line`, `line` | Page, cards, dividers |
| Text | `ink`, `muted` | Warm browns, never pure black |
| Photo | `photo`, `on-photo` | Grey dish placeholders |

Rules:
- Coral is the main colour. Blue is the tablecloth and a few small accents, never a button fill.
- No green anywhere.
- Pinky red only for important things (see Notices below); yellow only for sticky notes.
- Text on coral is always dark (`on-coral`), never white.

## Type

- **Kalam** (handwritten, bold) for screen titles (including the heading of an empty screen, like "Your pantry is empty"), dish names and sticky-note headings only. It's the "I wrote this card myself" touch.
- **DM Sans** for everything else: buttons, lists, labels, body text.
- Never set long text or buttons in Kalam.

## The button rule

Every button is a pill. Coral fill = the main action (one per screen). A 2px deep coral outline = any other action. No outline and no fill = information, not a button. See the Button component.

## Shapes and layout

- Phone first: 390px wide, 20px side gutter, 44px minimum tap targets, 54px buttons.
- Cards: `card` background, 1px `card-line` border, 16px corners. Only the hero recipe card tilts and has a shadow.
- Sticky notes are nearly square (4px) and tilt slightly.
- Bottom tab bar on main screens; hidden in shopping mode and cooking mode.
- Shopping mode: section tabs across the top, big rows, Next button at the bottom. Ticking an item leaves it in place; when every item in a section is ticked, its tab turns coral.
- Cook mode: **Stop cooking** top left, one step per screen in big 24px DM Sans, a coral progress bar, Back (outline) and Next (coral) fixed at the bottom. The leftovers check asks one ingredient per screen with three outline answers and no coral button, since none of them is the "main" one.

## Iconography

Simple line icons, 2px rounded strokes, 20-24px, in `deep-coral` when tappable and `muted` or `blue` in the tab bar. No emoji, no filled icon sets.

## Photos

We eat with our eyes: every recipe has room for a photo. Until there is one, show the grey dish placeholder, never a coloured block.

- The recipes that come with Forkcast (starter recipes and suggestions) each have a real photo, free to use under the Unsplash License. They're listed in `src/data/dishPhotos.ts` and [photo-credits.md](photo-credits.md). Recipes you add bring their own photo, and Spoonacular recipes bring theirs.
- If a photo doesn't load (no signal, a broken link), the grey placeholder shows instead (`DishImage`).
- Choose bright, close-up, overhead or three-quarter shots of the plated dish, cropped to fill.

## Where this comes from

Built from the Forkcast mock-up in Claude Design (all flows: Getting started, Plan → Shop → Cook, Adding recipes, Pantry, When plans change, Reminders & settings). The browsable version lives in Claude Design: https://claude.ai/artifact/Epd27tfo2FpknS7DTQqWLs . This file is the plain copy for the codebase; keep the two in sync. There is no dark mode yet.

## Tokens

### Colours

| Token | Value | Use |
| --- | --- | --- |
| `coral` | `#F7936F` | The main colour. Primary button fill, picked chips (border), ticks, progress bars, the logo bowl, a finished section tab. Text on it is on-coral. |
| `on-coral` | `#3A2416` | Text and icons on a coral fill. Never white on coral. |
| `deep-coral` | `#A9452A` | Secondary buttons: 2px outline and label on white. Also text links and small icon buttons (swap, back). |
| `coral-tint` | `#FFEDE5` | Background of a picked chip or option card, and of coral "done" confirmations ("Saved to My recipes"). |
| `coral-text` | `#A3402A` | Text on coral-tint, and small reminder notes in a list ("You marked this as run out"). |
| `blue` | `#2F5DA8` | Accent only: the selected bottom tab, the current section tab in shopping mode, small info tags (time, Keep stocked). Never a button fill. |
| `blue-tint` | `#E6EDF8` | Background of small blue tags and the current section tab. |
| `gingham` | `rgba(47,93,168,0.35)` | The gingham check in the 18px strip at the top of every screen, and in the logo's round plate. Decoration only. |
| `warn-bg` | `#FFF1F0` | Background of important notices only: a reminder to do something (take it out of the freezer), food going off, something that changed (Undo messages), something that went wrong. |
| `warn` | `#B23A48` | Text, icon and border on warn-bg. Pinky red. Never used for tips or decoration. |
| `note` | `#FFF3B8` | Sticky notes: how the app works and what's happening (Check if you have these at home, Getting your recipes…, Tip). |
| `on-note` | `#3B2A1E` | Text on a sticky note. |
| `surface` | `#FFFFFF` | Page background. Plain white, always. |
| `card` | `#FFFDF6` | Recipe cards, plan days, list sections, settings groups. A warm off-white. |
| `card-line` | `#EDE3CF` | Card borders and the rules between rows inside a card. Also the faint ruled lines on a recipe card. |
| `ink` | `#4A2C1A` | Main text. A warm dark brown, never pure black. |
| `muted` | `#5E4B3C` | Secondary text: dates, quantities, helper lines, unselected tabs. |
| `line` | `#E6E9F0` | Dividers on white: the tab bar and bottom bar top border, empty progress track. |
| `field-line` | `#D6DAE3` | Text field borders, unpicked chip borders, dashed "Run out" cards. |
| `box-line` | `#B9C0CC` | Empty checkbox and radio borders. |
| `photo` | `#E4E4E1` | Dish photo placeholder. Grey, never tinted. |
| `on-photo` | `#5E5E5A` | The dish icon and label on a photo placeholder. |
| `paper-margin` | `rgba(247,147,111,0.85)` | The coral margin line on a recipe card's lined paper. Decoration only. |
| `paper-rule` | `rgba(74,44,26,0.12)` | The faint ruled lines on a recipe card, every 32px. Decoration only. |

### Type

Fonts (Google Fonts): Kalam 400/700, DM Sans 400/500/600/700.

| Style | Font | Size / line height | Weight | Use |
| --- | --- | --- | --- | --- |
| `screen-title` | Kalam | 38px / 1.05 | 700 | The one big title at the top of a main screen. |
| `page-title` | Kalam | 32px / 1.1 | 700 | Recipe card title, section title in shopping mode, sheet titles (28-32px). |
| `dish` | Kalam | 20px / 1.15 | 700 | Dish names in lists and the heading of a sticky note. |
| `button` | DM Sans | 17px / 1.2 | 700 | Primary button label. Secondary buttons use 16px. |
| `item` | DM Sans | 15px / 1.35 | 600 | Shopping items, pantry items, settings rows. 18px in shopping mode. |
| `body` | DM Sans | 15px / 1.45 | 400 | Running text and helper lines under titles. |
| `small` | DM Sans | 13px / 1.4 | 600 | Quantities, which recipe needs it, dates. |
| `label` | DM Sans | 12px / 1.3 | 700 | Uppercase section labels above a card. |
| `tab` | DM Sans | 11px / 1.2 | 600 | Bottom tab labels (700 when selected). |

### Spacing

| Token | Value | Use |
| --- | --- | --- |
| `space-1` | `4px` | Between a title and its subtitle. |
| `space-2` | `8px` | Between chips and between sections and their label. |
| `space-3` | `12px` | Inside rows; between buttons in a stack. |
| `space-4` | `16px` | Card padding; side gutter in shopping mode. |
| `space-5` | `20px` | Screen side gutter. |
| `space-6` | `24px` | Between major blocks on a screen (18-24px). |

### Corner radius

| Token | Value | Use |
| --- | --- | --- |
| `radius-note` | `4px` | Sticky notes: nearly square, like paper. |
| `radius-box` | `7px` | Checkboxes. |
| `radius-md` | `12px` | Dish thumbnails, warnings, small inner cards. |
| `radius-lg` | `16px` | Cards, option cards, list sections, confirmations. |
| `radius-sheet` | `24px` | Top corners of a bottom sheet. |
| `radius-pill` | `27px` | Every button and chip is a pill (half its height). |

### Sizes

| Token | Value | Use |
| --- | --- | --- |
| `button-height` | `54px` | Primary and secondary buttons. |
| `button-small-height` | `38px` | Small outline buttons inside cards (Have it, Undo). |
| `touch-min` | `44px` | Smallest tappable area: chips, icon buttons, checkboxes. |
| `tab-bar-height` | `80px` | Bottom tab bar. |
| `gingham-strip` | `18px` | Height of the gingham strip and size of one check. |

### Shadows

| Token | Value | Use |
| --- | --- | --- |
| `shadow-home` | `0 4px 12px rgba(30,40,70,0.22)` | The gingham home button in the tab bar. |
| `shadow-card` | `0 6px 18px rgba(80,50,20,0.10)` | The recipe card on Tonight. Most cards have a border and no shadow. |
| `shadow-note` | `0 3px 8px rgba(80,50,20,0.12)` | Sticky notes. |
| `shadow-sheet` | `0 -6px 24px rgba(58,36,22,0.18)` | Bottom sheets. |
| `scrim` | `rgba(58,36,22,0.35)` | The dimmed screen behind a bottom sheet. |
| `scrim-strong` | `rgba(58,36,22,0.55)` | The greyed-out app behind a pop-up notice. |
| `shadow-popup` | `0 14px 34px rgba(40,25,10,0.32)` | A pop-up notice. |

## Components

### Button

Every button is a pill. Coral fill means "the main thing to do here"; a deep coral outline means "another thing you can do".

#### The button rule
- **Primary**: coral fill (`--coral`), dark text (`--on-coral`), 54px tall, 17px bold. One per screen, usually at the bottom.
- **Secondary**: white with a 2px `--deep-coral` outline and deep coral label, same 54px pill. Use it for every other action (Skip tonight, Add another, Start a new plan).
- **Small**: the secondary style at 38px, for actions inside a card or list row (Have it, Add to list, Undo, Enough). On shopping list rows, Have it is a round 44px icon button instead: the pantry jar in a deep coral outline.
- **Text link**: deep coral, bold, for quiet actions (Search all my recipes, Cancel, Keep looking).
- If it has no outline and no fill, it is information, not a button. Never style a button like a sticky note or a tag.
- No blue buttons and no green anywhere.
- Labels say what happens: "Swap it in", "Use lemons", "Make shopping list". The label can change with the choice ("Use lime juice").

### Chip

A choice you can switch on and off: diet, equipment, filters, days.

- Picked: 2px `--coral` border, `--coral-tint` fill, `--coral-text` label.
- Not picked: 2px `--field-line` border, white, `--muted` label.
- At least 44px tall. Pills, 14px bold.
- Option cards (Swap a meal, Skip tonight, pick a substitute) follow the same rule at card size: picked is coral border on coral tint with a filled coral round tick.

### Tag

A small label of information. Never tappable.

- Blue (`--blue` on `--blue-tint`): time, equipment, Keep stocked, Tonight.
- Coral tint (`--coral-text` on `--coral-tint`) for a fresh change, like "Just swapped" or "On your list".
- 12px bold, fully round, 3px by 10px padding.

### Notices: which one, when (decided by Aisling, 8 December 2026)

Five kinds of message, each with one job. Pick by what the message is for, never by how it looks.

| What it's for | Use | Looks like |
| --- | --- | --- |
| How the app works, or what it's doing right now | **StickyNote** | Yellow post-it, in the page |
| Something important: do this, this changed, this went wrong | **Warning** | Pinky red box, in the page |
| A change you might want back | **Undo message** | Pinky red, over the top of the screen, gone after 5 seconds |
| A step that can't be undone | **BottomSheet** asking "Are you sure?" | Slides up from the bottom, screen dimmed |
| A rare moment outside the everyday flow | **PopupNotice** | White card with a gingham top, in front of the greyed-out app |

"It worked" with nothing to undo (Saved, Marked as cooked) is a coral **Confirmation**.

### StickyNote

A yellow post-it for how the app works and what's happening: Check if you have these at home, Double-check your pantry goods, Getting your recipes…, About this plan, Tip, Do ahead (on a recipe), Coming soon.

- `--note` background, `--on-note` text, `--shadow-note`, 4px corners.
- Tilted very slightly (about 0.6 to 0.8 degrees, either way).
- Heading in the handwritten face at 20px, then one or two short lines in the body face.
- It can hold a text link, but never a button. Never use yellow for warnings, reminders to act or anything that went wrong.
- Use the `StickyNote` component; don't build one by hand with its classes.

### Warning

Pinky red, for important things:
- a reminder to do something: Before bed, take the beef out of the freezer (prep reminders on home and after shopping);
- food about to go off, something not bought yet;
- something that changed without you (a meal moved);
- something that went wrong: a recipe page we could not read, a recipe that wouldn't load.

- `--warn` text and icon on `--warn-bg`, 12px corners, one short sentence.
- It can have a short bold first line when the problem needs a name ("We couldn't get this recipe", "Some recipes didn't load"). "Getting your recipe…" is what's happening, so it stays a sticky note.
- Say what to do if there is something to do.
- Never use it for decoration or tips (those are sticky notes). If everything is red, nothing is.

### Undo message

Right after a change you might want back: Ran out, Taken out of the pantry, In your pantry, Taken off the list, Tonight's skipped, a meal moved or swapped, a recipe deleted.

- Pinky red: 2px `--warn` border on `--warn-bg`, 12px corners, `--shadow-card`. First line says what happened (bold), second what it changed. A pinky red outline **Undo** pill on the right.
- Slides in over the top of the screen, just under the gingham strip. It doesn't push the page down.
- One message for each change: tap Ran out three times and you get three. The newest is in front and the older ones peek out just under it, so a pile never covers more of the screen than one. At most 3 at once; the oldest goes first.
- Each leaves by itself after 5 seconds; a thin line along its bottom runs down to show the time left. It stays while your finger or keyboard is on it.
- On home, Undo puts back the plan from before the latest change only, so a new change replaces the message.
- Use `useUndoMessages()` from `src/components/useUndoMessages.ts`. Don't put Undo in a Confirmation.

### EmptyState and InfoBox

`EmptyState`: a screen with nothing on it yet, or the end of something (empty Pantry, All done after shopping). A 64px round icon on `--coral-tint` (coral fill on All done), a heading in the handwritten face at 30px, one or two lines saying what happens next, then the buttons.

`InfoBox`: a small `--card` box with a `--card-line` border and 16px corners, for a calm explanation that isn't a tip or a warning: "Why fill it in?", "No signal. Keep ticking…", "Plan with my recipes". Optional bold title in the body face.

### Confirmation

Shows that something worked and needs nothing more (Saved to My recipes, Changes saved, Marked as cooked).

- 2px `--coral` border on `--coral-tint`, 16px corners, coral round tick.
- First line says what happened; second, if needed, what it changed.
- No Undo here: a change you might want back gets an Undo message instead.
- Use the `Confirmation` component (`src/components/Confirmation.tsx`). Don't build a new coral box on a screen.

### RecipeCard

The old-fashioned recipe card: the heart of the look. Used for tonight's dinner and the saved recipe.

- Photo on top (or the grey placeholder), then lined paper: faint ruled lines every 32px and a coral margin line 15px in.
- Dish name in the handwritten face, as if you wrote it yourself.
- Tilted slightly (about 0.8 degrees) with `--shadow-card`. Only the hero card tilts; cards in lists stay straight.
- We eat with our eyes: always leave room for a photo.

### PhotoPlaceholder

Stands in for a dish photo until there is one. Plain grey (`--photo`) with a line-drawn dish in `--on-photo`.

- Never tinted blue or coral: colour there reads as a button or a note.
- Thumbnails are 52px with 12px corners; big photos have 14px corners or none at the top of a card.

### MealRow

One meal in the plan on home: thumbnail, meal and time, dish name (handwritten), an optional note, and a button to change it.

- Rows sit inside a `card` per day, divided by `--card-line`.
- Prep notes are deep coral; plain notes are muted.
- The change button is a 44px deep coral **⋯** icon button. It opens a bottom sheet: Swap for another meal (until shopping starts), Move to another day, Skip this meal.
- A skipped meal leaves a plain row ("Skipped: the curry moved on") in the day's card.

### ShoppingRow

One thing to buy. Tap the box to tick it off; press and hold the row for "I can't find this", "I have this at home" and "Don't need it".

- Empty box: 2px `--box-line`. Ticked: coral fill, dark tick, name struck through in muted.
- Second line: amount, then which recipes need it. Pantry notes ("You have about 100 g") use `--coral-text`.
- Ticked items stay where they are, ticked; they don't move or disappear (decided, December 2026).
- In shopping mode rows grow to 64px with an 18px name and a 30px box.

### PeopleStepper

How many people: a big number with "people" under it, a round deep coral outline minus on the left and plus on the right, on a `card`. One tap per person, 1 to 12; the button at the end of the range fades out. Used in Getting started, New plan and Settings (in Account).

### Switch

On or off settings: reminders, Keep this stocked.

- On: coral track. Off: `--box-line` track. White knob.
- The whole row (name, one-line explanation, switch) is the tap target.

### TabBar

The main places, in this order: List, Pantry, home, Recipes, Account. Always at the bottom, 80px tall, white with a `--line` top border (changed 7 December 2026: Tonight and Plan became one home screen; order changed 8 December 2026, decided by Aisling).

- **Home** is in the middle: a round gingham "plate" (86px, 12px `--gingham` checks, 2px white rim, `--shadow-home`) in a round bump in the bar, with a 56px white centre holding the bowl. The bowl is coral on home and `--muted` on the other tabs. No words under it; it's called "Home" for screen readers. (Chosen design E, 8 December 2026.)
- **Account** uses a little person icon. It holds Settings (people, diet, kitchen) and who you're signed in as. There's no settings gear anywhere else.
- The selected tab is blue (`--blue`, bold). The others are `--muted`.
- Hidden in shopping mode, while cooking, on a meal's recipe page, while making a plan and in Getting started, so the whole screen is for the task.

### SectionTabs

The supermarket sections across the top of shopping mode. Swipe sideways anywhere on the page to move to the next or previous section; on a computer, use the arrows beside the section title or the arrow keys. Tapping a tab jumps to it.

- Flat tabs on a line (not pills), 13px, so several fit across a phone. The row scrolls sideways and keeps the current tab in view.
- Current section: blue text and underline on `--blue-tint`, like the selected bottom tab.
- Not finished: muted text with a count ("1/3").
- Finished: coral fill with a tick. When a section is done the Next button turns coral too.
- The top left says **Stop shopping**, not "Back to list": your ticks are saved as you go, so you can carry on later. The list's button then says **Carry on shopping**.

### BottomSheet

A panel that slides up over the screen for a quick choice (press-and-hold on a shopping item, pick a substitute, Ran out?, a meal's options), and for **"Are you sure?"** before a step that can't be undone.

- White, 24px top corners, a grab handle, `--shadow-sheet`, the screen behind dimmed.
- Title in the handwritten face, one line of context, then the choices.
- Always has a way out (Cancel, Keep looking, No, keep it).
- "Are you sure?" sheets: the title is the question ("Delete Chickpea curry?"), the line under it says what happens, then "Yes, …" and "No, keep it". Today only **Delete this recipe** asks. If Undo can fix it, don't ask: do it and show an Undo message.
- Use the `BottomSheet` component (`src/components/BottomSheet.tsx`). It handles the dimmed screen, the handle and the title, closes on Esc or a tap outside, and keeps the keyboard inside the sheet while it's open.
- The dimmed screen behind uses `--scrim`.

### PopupNotice

A card in front of the app, for rare moments outside the everyday flow. More important than a sticky note, so the app behind is greyed out. Today: the end of getting started ("Your sample plan").

- White, 24px corners, `--shadow-popup`, the app behind greyed out with `--scrim-strong`.
- A gingham top with the Forkcast logo sitting on its edge: the round gingham plate with the coral bowl, the same as the home button.
- Title in the handwritten face, a short paragraph, then the buttons: one coral, the rest outline, and a quiet text link back if there's a way out.
- At most once per moment. Never for problems, tips, "done" messages or anything that shows up every week.
- Use the `PopupNotice` component (`src/components/PopupNotice.tsx`). Like the bottom sheet, it keeps the keyboard inside and closes on Esc when there's a way back.

### Gingham

The blue gingham strip and the logo: the country-kitchen tablecloth.

- **Strip**: 18px tall across the top of every screen (and top and bottom of the welcome screen). Two crossing 50% stripes of `--gingham` on white, 18px checks.
- **Logo**: the coral soup bowl from the home button, on a white centre in a round gingham plate, so the logo and the app match. White centre about 68% of the plate across, bowl about half the plate across. Its two wisps of steam and the round bowl look a little like a smiley face.
- **Browser tab icon (favicon)**: the coral bowl on its own, no gingham, so it stays clear at tiny sizes.
- Wordmark: "Forkcast" in Kalam bold, in `--ink`.
- Gingham is decoration. Never put text on it or use it as a button.
