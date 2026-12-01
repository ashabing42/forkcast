# Forkcast: product brief

*Status: draft for review, December 2026. This brief comes from a "grill me" interview. Anything marked **[ASSUMPTION]** is something we believe but have no evidence for yet.*

## 1. Problem

Getting from "I should cook" to "dinner is on the table" breaks down long before the cooking starts.

- **The weekly shop doesn't match the recipes.** Food gets bought without a plan, so it doesn't add up to actual meals.
- **Daily supermarket trips.** The result is a trip to the shop most days, usually about an hour before cooking, while already hungry. That leads to impulse buys and stress.
- **Forgetting what's at home.** Is there still rice? Have the tomatoes gone off? Without knowing, you either buy duplicates or find out mid-recipe that something is missing.
- **Deciding what to cook is exhausting.** Choosing a meal every day is the step that most often doesn't happen at all.
- **The fallback is takeaway.** When all of this gets too much, the evening ends with an order on Just Eat: more expensive, less healthy, and it feels like a small failure.

## 2. User

**Primary user: Aisling herself.** Forkcast is built first for one real person, then for people like her.

**The wider group:** people who don't hate cooking but find *getting started* too hard. Many of them have ADHD **[ASSUMPTION: based on a small number of friends, not research]**. Typical traits:

- They follow a recipe every time and don't improvise.
- Planning, list-making and remembering what's in the cupboard are the hard parts, not the cooking itself.
- They give up when there are too many decisions in a row.

## 3. Evidence

Honestly, this is thin:

- Aisling's own experience (strong, first-hand, but one person).
- A few friends, likely with ADHD, said the idea "sounds useful". **[ASSUMPTION: polite interest is not the same as people actually using it.]**
- No surveys, interviews, or usage data yet.

This is fine for phase 1, because phase 1 is designed to prove the idea works for Aisling before anyone else.

## 4. Alternatives already tried

| Alternative | What's good | Why it falls short |
|---|---|---|
| HelloFresh and similar meal kits | Removes planning and shopping | Limited and repetitive menus; you have to commit days ahead; no use of what you already have at home |
| BBC Good Food | Lots of reliable recipes | Only recipes: no plan, no shopping list, no pantry |
| Cookidoo (Thermomix) | Guided cooking that works well with the Thermomix | Tied to one appliance; doesn't plan your whole week or track your cupboard |
| Just Eat (takeaway) | Zero effort | Expensive, less healthy, and it's what happens when everything else fails |
| Earlier Forkcast versions (Lovable build, local prototype) | Proved some pieces (calendar file for reminders, unit conversion) | Being replaced; this rebuild starts fresh |

## 5. Value proposition

**Forkcast takes the thinking out of cooking at home.** It plans your meals, writes one shopping list that matches them, remembers what's already in your cupboard, and reminds you about prep like soaking chickpeas or defrosting chicken. The plan is flexible: no delivery boxes, no committing days ahead, and if you skip a meal the plan adjusts instead of falling apart.

## 6. Success metric

**For one month, every food shop Aisling does is planned and shopped through Forkcast.**

Supporting signals (useful, not required to pass):
- Fewer "emergency" supermarket trips on cooking days.
- Fewer takeaway orders.
- Less food thrown away.

**[ASSUMPTION]** If it works for Aisling for a month, it is worth testing with the friends who said it sounds useful.

## 7. Assumptions and risks

| # | Risk or assumption | Why it matters | How we reduce it |
|---|---|---|---|
| 1 | **Adding the first recipes feels like a chore** (biggest risk) | If My Recipes stays empty, plans are only built from search results, and the app feels generic | Make link import and the guided "add a recipe" flow very smooth; let any search result be saved in one tap |
| 2 | Spoonacular recipes may be too simple or not to taste | Plans built from them may not be meals she wants to cook | Mix in My Recipes; let her swap any meal; review recipe quality early |
| 3 | Link import may fail on some websites | Frustrating at exactly the moment we want her to add recipes | Always offer a fallback: paste the text or use the guided add |
| 4 | Keeping the pantry up to date is effort | A wrong pantry means a wrong shopping list, and trust drops | Every pantry update is one tap; updates happen naturally while shopping and after cooking |
| 5 | Cookidoo connection | Aisling uses it, but there is no known public way to connect | Out of scope for phase 1; investigate later |
| 6 | Nutrition data from Spoonacular has gaps | "Balanced" plans could be off | Aim for general balance, not exact numbers; don't show precise figures as if they were exact |
| 7 | **[ASSUMPTION]** People with ADHD share this problem in the same way | Decides whether this grows past one user | Test with friends after the one-month goal is met |
| 8 | **[ASSUMPTION]** A calendar file is enough for prep reminders | Phone notifications from a web app are harder | Use calendar file first (worked in the old version); revisit notifications later |

## 8. Phase 1 scope

**In:** Google sign-in, onboarding (diet and kitchen equipment), recipe search, My Recipes (save from search, import from link, guided add), the planner (3 to 14 days, number of people, chosen meals), a combined shopping list with a pantry check, "This week's shop" and Pantry tracking, cook mode, "Tonight's menu" home screen, handling skipped meals, and prep reminders through a downloadable calendar file.

**Out (later):** voice input (shown as "Coming soon"), Cookidoo connection, live calendar sync, phone push notifications, sharing with others, a native phone app, and better recipe guidance for less confident cooks.

Full detail is in the [PRD](PRD.md).
