# Forkcast: product requirements (PRD)

*Status: draft for review, December 2026. Read the [product brief](brief.md) first for the why. Visual design follows Aisling's existing design mock-up; this document describes what the app does, not how it looks.*

---

## 1. Overview

Forkcast is a mobile-first web app that plans home cooking from start to finish: what to cook, what to buy, what's already in the cupboard, and when to start prep. It is built for people who are happy to follow a recipe but find planning and getting started hard.

**Goal for phase 1:** for one month, every food shop Aisling does is planned and shopped through Forkcast.

### Platform (agreed so far)

| Area | Decision | Status |
|---|---|---|
| Type of app | Web app, designed for phone screens first. Not a native app. | Decided |
| Sign-in | Google login | Decided |
| Hosting | Cloudflare Workers (see [deployment](deployment.md)) | Decided |
| App code | TypeScript, React and Vite | Decided |
| Database and accounts | Supabase (data and Google login) | Decided, added later |
| Recipes | Starter recipes written by us, built into the app. Spoonacular API for recipe search only (a **Premium** feature). Importing from a link is done by Forkcast itself, without Spoonacular. | Decided (December 2026) |

No other technical choices are made in this document.

---

## 2. Users

**Primary user:** Aisling. Every feature should pass the test "would this help Aisling actually shop and cook through Forkcast this month?"

**Wider audience (later):** people, often with ADHD, who don't mind cooking but struggle to start. They follow recipes exactly, don't improvise, and are put off by lots of decisions.

**Design principles that follow from this:**
1. **Fewer decisions.** Suggest a sensible default; let the user change it.
2. **One tap to update.** Anything the user has to keep up to date (pantry, shopping) must be one tap.
3. **Forgiving.** Skipped meals and changed plans are normal, not errors.
4. **Exact recipes.** Always show precise quantities and steps; never assume the cook will "work it out".

---

## 3. Features and user flows

### 3.1 Sign-in and onboarding

**What it does:** gets a new user from zero to their first plan, and records what they can eat and what they can cook with, so plans only include recipes they can actually make.

**The first-run journey (decided by Aisling, 8 December 2026; replaces the 8-step version of 7 December):**
1. **Landing page** at the main address, for anyone new (not signed in, no answers, no plan on this phone). Its one main button is **Get started**. A small **Sign in** link at the top is for people coming back on a new phone; it brings them back to home. The page is always at `/about`.
2. **Getting started**, 5 steps counted as one flow ("Step 1 of 5" to "Step 5 of 5"), one per screen, no sign-in needed. Order changed by Aisling on 12 December 2026: the plan questions come first, then food, then kitchen (it was food, kitchen, when, who):
   1. **When are we cooking?** One screen: when to start (**Today**, **Tomorrow** or **Pick a date**; today is allowed here), how many days, and which days (every day is on; tap a day to switch it off).
   2. **Who's eating, and when?** How many people (1 to 12, starts at 2; saved as the Account number too) and which meals.
   3. **What do you like to eat?** Vegetarian, Vegan, High protein, Gluten free, Dairy free, plus a free-text "Anything to leave out?" (placeholder: "Allergies or foods you don't eat, like peanuts"). No skip: nothing picked means no restrictions.
   4. **What's in your kitchen?** Oven, Hob, Microwave, Air fryer, Slow cooker, Thermomix. Oven and hob are picked to start, so it's just **Next**. No skip; nothing picked counts as oven and hob.
   5. **Your sample plan.** A pop-up notice in front of step 4, the kitchen question (the app greyed out behind it; decided by Aisling, 8 December 2026), titled "Your sample plan": "Forkcast comes with some sample recipes built in, but to get the most out of the app you should add your own. We'll show you an example meal plan for your week." Two buttons, and both make the plan from the sample recipes:
      - **Log in to add recipes** (the main button): signs in with Google, then opens **Add a recipe** (3.2.2). The sample plan is waiting on home.
      - **See sample plan**: goes to home.
3. **Home** (What's cooking?, the bowl in the middle of the bar), with the sample plan below tonight's meal.
4. **Shopping list**, with the cupboard questions. Signed out, a note at the top, "Log in to save this list for later", in the calm cream info box style, with a **Sign in with Google** button (changed 8 December 2026, was a card at the bottom), so people who chose See sample plan can still sign up. Their answers, plan, list and pantry carry over. Signed out, **Go shopping** still works.
5. **Coming back:** the main address goes straight to **home**. **Signing out** (on Account) goes to the landing page.

**Behind sign-in (decided by Aisling, 8 December 2026):** **Add a recipe**, **Pantry** and **Account** (where Settings live). Signed out, they show a friendly "Sign in to…" card. Signed out, people can still use the landing page, the questions, home, the shopping list, shopping mode and My recipes (looking at recipes, including any already added on this phone, which stay). This replaces the 7 December rule that adding recipes worked signed out.

All onboarding answers can be changed later in Settings, on the Account tab, where changes save straight away.

**Requirements:**
- Recipes that need equipment the user doesn't have are left out of plans.
- Recipes that break a dietary need are left out of plans and marked in search.

**Also built (December 2026):**
- **New plan** asks how many people (step 2 of 3, with the meals), starting from the Settings number. The plan keeps its own number, so changing Settings later doesn't change a plan you've made; the shopping list and cook mode use the plan's number. Plans made before this use the Settings number.
- The answers, and which sample recipes were deleted, are kept on the phone and in the account once signed in, like the pantry and list (needs `supabase/migrations/0003_answers_and_samples.sql` run once).
- **Settings decide which recipes you're offered (decided 7 December 2026).** See "How Forkcast picks meals" in 3.3. Vegetarian, vegan, gluten free, dairy free, foods to leave out and equipment are hard rules; high protein is a strong preference. They apply to new plans, swaps and recipe search.

---

### 3.2 Recipes

There are three places to find recipes: **Starter recipes**, **Search** and **My Recipes**.

**Why it's set up this way (decided December 2026):** Spoonacular's free plan gives the whole app a small daily allowance of "points" (about 50 a day), shared by every user, and only lets us keep its recipes for an hour. So Forkcast must work well without it: starter recipes and My Recipes cost nothing, and Spoonacular is used only when someone actually searches.

#### 3.2.0 Starter recipes

- 26 simple, easy recipes, written by us (not Spoonacular), always there for every user, with or without signing in. Changed from about 5 by Aisling, 11 December 2026: there are samples for every meal (breakfast, lunch, dinner, snacks) and for every diet, so a plan from My recipes works for most people straight away. Each one has a photo (see docs/photo-credits.md).
- Shown first on the Recipes tab, so a new user has something to plan with straight away.
- Each one follows the same rules as a saved recipe (title, servings, exact metric quantities, steps, equipment).
- They can be planned like any recipe in My Recipes.
- **Marked as samples (decided 4 December 2026):** each one has a small blue **Sample** tag with a label icon, and a line at the top of My recipes explains it. Open one to **Delete this recipe**; My recipes then says "Deleted …" with **Undo**. If every sample is deleted, My recipes offers **Bring back the sample recipes**.

#### 3.2.1 Search (Premium)

Search is marked with a **Premium** tag. **For now there is no paywall:** Forkcast is a class demo, so everyone can use it. If Forkcast becomes a real product, search is the first candidate for a paid plan.

Opening the Recipes tab (My recipes) uses no Spoonacular points.

**Find new, with filters (decided by Aisling, 8 December 2026, inspired by the Lovable version's Discover page):** opening **Find new** shows **Popular recipes for you** straight away, instead of an empty page, so it costs one search. Under the search box are two rows of chips that scroll sideways: **Any meal / Breakfast / Lunch / Dinner**, and **Under 30 min / Vegetarian / Vegan / Gluten free / Dairy free**. The diet chips start as the diet from your answers and can be switched off here; foods you avoid are always left out. Changing a chip searches again (with your words, if any). When nothing matches and a filter is on: "Nothing matches all of that. Try fewer filters, or different words." with **Clear filters**. **Show more** loads the next 12. Each search, filter change and Show more uses some of the daily allowance (about 1.5 points); our server keeps each answer for an hour, so repeating the same search is free. Still only recipe numbers are kept, never the recipes.

1. User searches by name, ingredient or type (e.g. "chicken traybake").
2. Results come from Spoonacular, filtered by the user's dietary needs and foods to leave out (built December 2026). Equipment isn't filtered in search yet.
3. User opens a recipe to see ingredients, quantities, steps, time and rough nutrition.
4. User can **Save to My Recipes** or **Add to plan**.

#### 3.2.2 My Recipes

The user's own collection. A recipe gets here in three ways:

**a) Saved from search.** One tap.

**b) Imported from a link** (e.g. a BBC Good Food page).
1. User pastes a link.
2. Forkcast pulls out the title, ingredients, quantities, servings and steps. **Forkcast does this itself, without Spoonacular** (decided December 2026): most recipe sites include a hidden, standard description of the recipe for search engines, and our server reads that. It costs no Spoonacular points. If a page doesn't have it, the user is offered paste/type or the guided add.
3. Quantities are stored **per person**, so they scale to any plan size.
4. User sees a preview and can fix anything before saving.
5. If something is missing (e.g. no servings found), Forkcast asks just that question.

**c) Added by hand.** Two options:
- **Paste or type** the recipe as text. Forkcast tries to sort it into ingredients and steps, then asks the user to check. **Reads real copies (8 December 2026):** it skips the bits that come along when you copy from a recipe site (Print, Pin, "US Customary Metric", "1x 2x 3x", difficulty, "Step 1" labels, notes), understands headings with marks or extra words ("## Method", "**Ingredients (serves 2):**"), leaves out sub-headings like "For the sauce", takes the total time (or prep plus cook), drops a description above the ingredients, and splits a method written as one paragraph into one step per sentence.
- **Guided add:** a friendly question-and-answer flow, one question at a time:
  "What's it called?", "How many people does it serve?", "What's the first ingredient and how much?" (repeat), "What's the first step?" (repeat), "Any equipment needed?", "Roughly how long does it take?", "Does anything need doing ahead, like soaking or defrosting?"
- **Voice input:** shown with a "Coming soon" label. Not built in phase 1.

**How adding works (built 7 December 2026):**
- All three ways end on one **Check your recipe** screen: name, serves, minutes, ingredients (each line shows how it will be counted, like "400 g · kidney beans"), steps, which meals, which diets, kitchen equipment, and anything to do ahead. **Save to My recipes** is the one main button.
- Amounts are read from the text: kg, pounds and ounces become grams; litres, pints and cups become millilitres (cups of foods we know, like rice or flour, become grams); spoons and pinches stay as they are; "2 x 400g tins" becomes 800 g; "to taste" has no amount. The recipe keeps its own number of people, and plans scale from it.
- **Diets and equipment are guessed and you confirm them.** Diets are guessed from the ingredients and equipment from the steps, shown ticked for you to check, because plans treat them as hard rules. Meals are guessed from the title or the page's category (dinner if unsure). Protein isn't known, so your recipes don't count as high protein.
- **Link import** is done by our own server at `/api/import`. It only opens ordinary web addresses (not this computer or a home network) and keeps nothing. If a page can't be read it says why and offers **Paste the recipe instead** or **Add it step by step**, keeping the link with the recipe.
- If servings aren't found, the check screen asks just that ("We couldn't find this on the recipe").
- Your recipes go first in My recipes and in plans, before the samples. **Change this recipe** and **Delete this recipe** are on each one. Delete asks "Delete …?" first (**Yes, delete it** / **No, keep it**), then My recipes offers Undo. Sample recipes work the same way. Deleting hides it, so a plan that uses it keeps working.
- They're kept on the phone and in the account (`saved_data`, as "recipes"), which needs `supabase/migrations/0004_my_recipes.sql` run once. Until then they stay on the phone only, and go up the next time the app opens after it's run.

**Requirements:**
- Recipes in My Recipes (imported, typed or guided) belong to the user and are kept for as long as they want them. Spoonacular recipes can't be kept long-term under its free plan, so "Save to My Recipes" from search may need to keep just a link back to Spoonacular, or ask the user to check and keep their own copy. To decide when we build saving.
- Every saved recipe has: title, servings, ingredients with quantity and unit, steps, equipment needed, and any prep-ahead steps (with how far ahead).
- The user can edit or delete any recipe in My Recipes.
- Prep-ahead steps (soak overnight, defrost the day before) are captured so reminders can be made from them.

---

### 3.3 Planner

**What it does:** builds a meal plan for a chosen number of days.

**Flow:**
1. User taps **New plan** (beside Coming up on home), or **Make a new plan** when the last plan is done.
2. Answers 3 questions, one per step, with a back button on every step (changed 8 December 2026, decided by Aisling). The first two are the same screens as getting started (3.1), so a change to one shows in both:
   - **When are we cooking?** Start: **Today**, **Tomorrow** (the default) or **Pick a date** (the date picker shows only while that's picked). **How many days:** a dropdown from 3 to 14 days, shown in words, e.g. "Thu 3 → Wed 9 (7 days)". **Which days:** one circle per day; tap a day to switch it off. Nothing is planned or bought for a day that's off, and it isn't shown in the plan.
   - **Who's eating, and when?** How many people (starts from the Settings number) and which meals: breakfast, lunch, dinner, snacks, any combination.
   - **Where should recipes come from?** Three option cards: **My recipes**, **Search new recipes** (Premium) or **A mix of the two**.
   - Recipes follow the diet, foods to avoid and kitchen in Settings. *Later:* a dietary filter just for this plan (e.g. "high-protein this week"), starting from Settings.
   - Forkcast **remembers** the length, meals and recipe choice for next time. The start date is always fresh.
3. Forkcast builds the plan.
4. User reviews it day by day and can **swap** any single meal for another suggestion, or pick one themselves.
5. User taps **Make shopping list**.

**Where recipes come from and which ones fit (decided and built 7 December 2026):**
- **My recipes:** only recipes in My recipes (for now, the starter recipes you haven't deleted). The first plan after getting started uses these.
- **New ones (Premium):** searched from Spoonacular for each meal, already filtered by diet and foods to leave out. Spoonacular's free plan only lets us keep its recipes for an hour, so **a plan keeps just each recipe's number** and the recipe is fetched again when it's needed (the plan, the list, cook mode). Our server keeps them for an hour too, so this uses little of the daily allowance. Once the shopping list has been worked out it's kept on the phone, so it still works in the shop without signal; cook mode needs signal for these recipes. If Spoonacular can't be reached when you make a plan, New plan asks first (decided 7 December 2026): **Make the plan with my recipes** or **Try again**. (A recipe that can't be fetched later, for a plan that's already made, comes from Forkcast's own collection and the plan says so.)
- **A mix:** one of yours, one new, in turn.
- **Hard rules, never broken:** vegetarian, vegan, gluten free, dairy free, foods to leave out ("nuts" also leaves out peanut butter and almonds), and equipment you don't have (a recipe that needs an oven is left out if you have no oven). A recipe that breaks one is never suggested, in a plan or a swap.
- **High protein is a preference:** high-protein recipes are picked first (about 25 g of protein a portion for lunch and dinner, 15 g for breakfast, 10 g for snacks). If there aren't enough for every day, others fill in and the plan says so.
- **Not enough recipes:** with **My recipes**, after step 3 New plan asks how to fill the other days (New ideas, Repeat my favourites, or a shorter plan; see the edge cases in 4). With Search new or A mix, repeats are noted on the plan. If nothing fits a meal at all, that meal is left out of the plan with a note suggesting Search new recipes or A mix, or changing Settings. If nothing fits any meal, New plan says so and doesn't make an empty plan. If our recipe search isn't answering, New plan asks first too.
- The plan keeps the rules it was made with and every recipe that fitted, so swaps follow the same rules and cost nothing. Changing Settings applies to the next plan.

**How Forkcast picks meals, in order of priority:**
1. **Fits the rules:** dietary needs and available equipment.
2. **Balanced nutrition, in general terms:** each meal has a sensible mix of the main macros (protein, carbs and fat), with vegetables, judged roughly. Not calorie counting or exact targets.
3. **Shared ingredients:** prefer recipes that use the same ingredients (e.g. two chicken dishes, or one bag of spinach across two meals) to reduce waste and cost.
4. **Variety:** avoid repeating the same recipe in one plan unless the user chose it.

**Locking the plan (decided):** once the user starts shopping (ticks the first item), the meal list is locked. After that, meals can still move to other days or be skipped (see Skipped meals), but no meal can be swapped for a different recipe.

---

### 3.4 Shopping list

**What it does:** turns the plan into one combined list, minus what's already at home.

**How the list is built:**
- Ingredients from every recipe in the plan are **added together** (e.g. 200 g onion + 150 g onion = 350 g onion).
- Quantities are **converted to grams** (or millilitres for liquids) wherever possible, so different recipes can be combined.
- Some items stay in **units** because that's how you buy them: e.g. 3 onions, 2 peppers, 1 garlic bulb, 6 eggs.
- What's at home decides what's left off. See "Pantry rules" below.
- Items are grouped by shop section (fruit and veg, meat, dairy, cupboard, etc.).

**Pantry rules (how the plan and the pantry decide what to buy):**

The pantry only records what's at home. Only a plan decides what to buy. Running out of something never adds it to the list on its own (except "Keep stocked" items, see 3.5).

For each ingredient the plan needs:

| What the pantry says | What the shopping list does |
|---|---|
| Have it, with enough (e.g. about 500 g rice, plan needs 300 g) | Left off the list. Shown under **"Double-check your pantry goods"** at the top: "In your pantry: about 500 g · This plan needs 300 g". |
| Have it, but not enough (e.g. about 100 g rice, plan needs 300 g) | On the list, with a note: "You have about 100 g". |
| Have it, no amount (spices, oils, rice) | Left off the list. Shown under **"Double-check your pantry goods"** at the top: "In your pantry: some · This plan needs 1 tsp". |
| Marked Run out | Straight onto the list. No need to ask. |
| Never asked about | Under **"Check if you have these at home"** at the top: **Have it** (moves to Pantry) or **Add to list**. |

**First shop:** the app knows nothing yet, so "Check if you have these at home" is longer. Items there are grouped (oils and sauces, herbs and spices, rice and pasta), each group with a **Have all of these** button.

**"Double-check your pantry goods" (decided 7 December 2026, replaces "Check you have enough" and "Using from your pantry"; renamed from "Check you have these" by Aisling, 12 December 2026):** everything the plan needs that the pantry says you have sits at the very top of the list, each with how much the pantry has and how much the plan needs. The sticky note says: "Your pantry says you have these, so they're not on the list. Have a quick look that there's enough." Each has **Enough** (it disappears from this section, with an Undo message: it's in the pantry, so there's nothing to do) and **Add to list** (it goes on the list for this plan). They aren't on the list unless you add them.

**Simpler list rows (decided by Aisling, 12 December 2026):** outside shopping mode, each row on the list shows only the item and its amount ("Onions · 2"), not which recipes need it. Shopping mode still names the recipes.

**Have it instead of tick boxes (decided by Aisling, 8 December 2026):** outside shopping mode, list items have no tick box. Each has a **Have it** button instead (on the list itself, a small round pantry-jar icon on the right of the row, decided by Aisling 12 December 2026): the item goes in Pantry (as "have", no amount) and comes off the list, with an Undo message. Signed out, Have it (here and in "Check if you have these at home") opens a pop-up asking you to sign in, because the pantry is kept in your account. Things ticked in shopping mode still show on the list, ticked, marked "In the trolley". Ticking happens only in shopping mode.

**In the shop (shopping mode):**
- Tap an item to **tick it off** as bought. It moves to **This week's shop**.
- Or tap **"Actually, I have this at home"**. It moves to **Pantry** and leaves the list.
- The user can add their own extra items (e.g. "milk") that aren't tied to a recipe.
- **Works without signal (decided):** the shopping list must keep working offline in the supermarket. Ticks and "I have this at home" taps are saved on the phone and synced when the connection returns.

**Pantry built (decided, December 2026):** the pantry now answers the cupboard questions, following the Pantry rules above. "Have it" and "Have all of these" put the item in Pantry, so it isn't asked about again. "A lot" means 100 g or ml or more, or whole tins and packs; spoonfuls, pinches and "to taste" are "a little". "Enough" and "Add to list" answers are kept for that plan's list only. If Pantry knows roughly how much is left (in g, ml or a number of things), the list compares it with what the plan needs: enough stays off ("You have about 500 g"), too little goes on the list with the same note. Ticking off cupboard food (or anything Pantry already knows) puts it back in Pantry as "have", with no amount; unticking undoes that. Ticked items stay in place, ticked. The pantry is kept on the phone, and in the account when signed in (see "Saved to your account" below).

**Saved to your account (decided, December 2026):** when you're signed in, the pantry, the shopping list (ticks, answers, extras) and cooking progress are kept in your account as well as on the phone. The phone copy always comes first, so the list works without signal in the shop; a copy goes to the account a second after each change, and anything sent without signal goes up when the signal comes back or you reopen the app. When two phones disagree, whichever changed last wins. The plan follows the same rule (decided 8 December 2026): opening the app on a phone never replaces a newer plan from another phone, and the sample plan from getting started never replaces a plan already in the account. Signing out leaves the phone's copy where it is, as it does for the plan.

**Go shopping (decided, December 2026):** the list always has a **Go shopping** button (the main coral button, kept in reach as you scroll). It opens shopping mode: the tab bar hides, the supermarket sections are tabs across the top, items are big rows you tick in place, and a section's tab turns coral when everything in it is ticked. Swipe sideways (or use the arrows on a computer) or tap **Next** to move between sections. You don't have to shop in order: **Next** goes to the next section that still has something to get. **Finish shopping** is always there beside it; if anything isn't ticked, it says how many and that they stay on the list, with **Keep shopping** or **Finish anyway**. When everything is ticked, an **All done!** post-it pops up. Finishing (or Finish anyway) opens the **All done!** screen: how many things are in the trolley, that the cupboard things are in your pantry now (signed in only, since Pantry needs sign-in), the things you didn't get (they stay on the list; swapping the meals that need them comes later), any Before bed reminder, and **See what's cooking tonight**. **Stop shopping** leaves shopping mode and keeps every tick, so the list is ready to carry on later. Your own extras (e.g. "milk") go into the right section in shopping mode; on the list they stay under "Your extras". When Pantry arrives, its answers replace these questions, following the Pantry rules above. The number of people isn't asked yet, so the list assumes 2.

---

### 3.5 This week's shop and Pantry

Forkcast tracks food in two places:

| | **This week's shop** | **Pantry** |
|---|---|---|
| What's in it | Food bought for specific meals in the current plan | Food that lasts across several meals and plans (oil, rice, spices, leftovers of bigger packs) |
| How things arrive | Ticked off on the shopping list | Pantry check "Have it", "I have this at home", or leftovers after cooking |
| How things leave | Used up when the meal is cooked, or moved to Pantry if some is left | Marked **Run out**, by hand or by answering "Finished" after cooking |

**Requirements:**
- In Pantry, the user can mark an item **Ran out**. It leaves the pantry (with Undo): there is no "Ran out" section (decided, December 2026: if it ran out, it's just not there). It is **not** added to the shopping list by itself: it comes back on the list only when a plan needs it, unless the user picks **Add to list now**.
- **Keep stocked:** the user can mark items they always want at home (e.g. milk, coffee). When a Keep stocked item runs out, it goes on the next shopping list straight away, whether or not a plan needs it.
- Pantry has an optional **Note what's in your cupboards** screen ("What's in your kitchen right now?", grouped by type). Tapping a food opens the same "how much" sheet as adding by hand; tapping it again takes it out. It is not part of onboarding: the pantry mostly fills itself from the shopping list's "Have it" answers.
- The user can add or remove pantry items by hand.
- Pantry items don't need exact amounts. "Have it" is enough for things like spices. Amounts are tracked where they matter (e.g. 300 g rice left).
- **Adding by hand asks how much (decided, December 2026):** a number and a unit (g, kg, ml, litres or items), with the likely unit picked already. The sheet has one button, **Add to pantry** (or **Save**), and **Cancel**. Leave the amount empty and it's added as "Some" (changed December 2026, replacing "Skip, I just have some"). The amount can be changed by tapping the item's name. "Have it" on the list stays one tap and doesn't ask.
- **Ran out (decided, December 2026):** the button and section say **Ran out**, not "Run out". Tapping it opens a sheet: **Add to list now** or **When a plan needs it** (or Cancel). Keep stocked items skip the question and go on the list.
- **How it looks (decided, December 2026):** items grouped by type (rice, pasta and dry food; oils, sauces and spreads; herbs, spices and stock; tins and jars; fridge, freezer and fresh), each with a **Ran out** button and "About 500 g" when you've said how much, or "Some" when you haven't. Tapping a name opens a sheet with the amount, the **Keep this stocked** switch and **Remove from pantry**. Marking Ran out, or Remove from pantry, shows a red Undo message at the top: one for each tap, each gone after 5 seconds (decided by Aisling, 8 December 2026).

---

### 3.6 Cook mode

**What it does:** walks the user through a recipe one step at a time, then updates what's left.

**Flow:**
1. From Tonight's menu or the plan, the user taps **Start cooking**.
2. First screen: ingredients with quantities scaled to the number of people, and equipment needed.
3. Then one step per screen, swiping or tapping **Next**. Big, readable text.
4. Last screen: **Cooked it**.
5. Forkcast then asks, ingredient by ingredient (only for things that might have some left): **"Finished, or how much is left?"** with quick answers (Finished / About half / Enter amount).
6. Leftovers move to Pantry; finished items are removed. The meal is marked as cooked.

**Requirements:**
- The screen should stay on while cooking, if the phone allows it. **Checked (December 2026):** every current browser supports keeping the screen on (the Screen Wake Lock API, Safari 16.4 and later). If a phone says no (low battery mode), cooking still works and the screen just sleeps.
- The user can leave and come back to the same step.
- The ingredient check can be skipped; Forkcast then assumes everything used was finished.

**Cook mode built (decided, December 2026):**
- **Where it starts:** **Start cooking** on home for tonight's meal, or on a meal's recipe page (tap any meal in the plan to open it). Each recipe has its own address (e.g. `/cook/curry`). The tab bar hides while cooking.
- **First screen:** the dish name, time, "For 2 people", the ingredients with amounts scaled to the plan's number of people (counted things in halves, weighed things to the nearest 5 g or ml), and a "Get out" list of equipment. If shopping has started and an ingredient for this meal is still unticked on the list, a warning says "Not bought yet". One coral button: **Start step 1**.
- **Steps:** one per screen, big text, a coral progress bar ("Step 3 of 6"), **Back** and **Next** at the bottom (swipe, or arrow keys on a computer). **See ingredients** opens the list over the step, for exact amounts. The last step's button is **Cooked it**.
- **Leave and come back:** **Stop cooking** keeps your place. Tonight's button then says **Carry on cooking**, and the first screen says **Carry on from step N**.
- **Cooked it** marks the meal as cooked today (a "Cooked" tag on Tonight and on the plan), then asks about leftovers.
- **Which ingredients it asks about:** weighed or measured food (rice, coconut milk, spinach, bread slices), where a bag or carton probably has some left. It doesn't ask about spoonfuls (a jar of curry paste is assumed still there, as in the Pantry rules), tins, or counted things like onions (you bought what the recipe needs).
- **One question per screen:** "Coconut milk. You used 200 ml. Finished, or how much is left?" with **Finished**, **About half left** and **Enter amount**, plus **Back** to change the last answer.
  - **Finished:** if it's in Pantry, it's marked Ran out (Keep stocked items go on the list; others only when a plan needs them). If Pantry never knew about it, nothing changes.
  - **About half left:** half of what Pantry thought you had or, if it didn't know, about as much as you used. Rough on purpose.
  - **Enter amount:** the same "how much" field as Pantry. Leftovers, fresh ones too (spinach), go into Pantry with that amount.
- **Skip these questions (decided, December 2026):** what you used is taken off where Pantry knows roughly how much you had (Ran out if that's all of it), as a first guess. Then, the next time you open Pantry, a **Check what's left** card at the top lists those ingredients ("After cooking chickpea & spinach curry. How much is left?"), showing the guess ("About 350 g?"). Each has **Finished** (Ran out, or nothing if Pantry never had it) and **Some left** (the same "how much" sheet; left empty, it's "some"). Each answer takes it off the card. The last cooking screen says "Next time you open Pantry, it'll ask how much is left."
- **Last screen:** "Enjoy your …", a confirmation, what's left of each thing, and **Back to tonight**.
- Amounts are scaled to the plan's number of people for every recipe: yours, Forkcast's own and Spoonacular's. Ounces, pounds, litres and cups are converted to grams or millilitres (as on the list); spoons, pinches and dashes stay as they are, and aren't asked about after cooking.

---

### 3.7 Home screen: What's cooking?

**What it does:** the first thing the user sees, and the coral bowl in the middle of the tab bar. Answers "what am I cooking tonight?" with no decisions needed, then shows the rest of the plan. Tonight and Plan used to be two tabs; they became this one screen on 7 December 2026 (decided by Aisling).

**Shows, from the top:**
- Today's date and **What's cooking?**
- A **menu card** for tonight's meal, with **Start cooking** (the coral button) and **Skip tonight**.
- **Nothing tonight** (a day off, tonight skipped, or the plan starts later): a short line saying why, then the **next meal** on its own card, clearly marked **Next up on the menu** with its day and date in a blue label (e.g. "Tomorrow, Tuesday 8 December"). This replaced the old "Nothing planned tonight" card.
- Any **prep to do now** for upcoming meals (e.g. "Take the chicken out of the freezer for tomorrow").
- Any **use-it-soon nudges** (e.g. "Your chicken needs using by Thursday").
- **Coming up** (the rest of the plan): the dates, a short summary, any notes about the plan, then each day from tonight on (not repeating the meal in the big card; days gone by aren't shown). Each meal has its **⋯** button to swap, move or skip it. **New plan** sits beside the heading.
- **Tapping a meal opens its recipe page, not cook mode** (decided by Aisling, 8 December 2026). The page is the recipe card on lined paper: dish, time, steps and people, **You will need**, then **Ingredients** with amounts sized for the plan (anything still unticked on the list once shopping has started says **Not bought yet**). Below the card: any do-ahead note and the method. **Start cooking** stays at the bottom of the screen; the tab bar hides, and **Home** at the top goes back.
- **Shopping list** at the end. It's the coral button when there's nothing to cook tonight.
- **The plan is done** (its last day has gone by, or every meal left on it has been cooked, decided by Aisling 8 December 2026): a card saying **That's the plan done** ("You've cooked everything on your plan. Nice work!" or "Your last plan has finished.") with **Make a new plan** as the coral button, which opens New plan (3.3).
- No plan at all: **Nothing planned yet** with **Make my first plan**.

---

### 3.8 Skipped meals

Skipping is normal and should feel that way.

**Flow:**
1. User taps **Skip tonight** (or skips any meal in the plan).
2. The plan **stretches**: remaining meals move forward one slot, and the plan's end date moves back.
3. Meals with **perishable ingredients** (fresh meat, fish, soft veg, herbs) are moved earlier so they're cooked before the food goes off.
4. If a perishable item can't be fitted in time, Forkcast nudges: "Your chicken needs using by Thursday" (shown on Tonight's menu).

**Requirements:**
- Forkcast needs a rough "use within X days" for fresh ingredients. **[ASSUMPTION: a simple built-in list by food type is good enough; no real expiry dates are tracked.]**
- Prep reminders move with the meal they belong to.

**How it works (built December 2026, for Aisling to confirm):**
- **Skip tonight** on home skips straight away, with a confirmation and **Undo**. Home then says tonight was skipped and which day the meal moved to, and shows the next meal as **Next up on the menu**.
- In the plan (on home, below tonight), each meal's **⋯** button opens a sheet: **Swap for another meal**, **Move to another day**, **Skip this meal**. Once shopping has started (anything ticked on the list), Swap is hidden and the sheet says why.
- Skipping moves the skipped meal and every later meal of the same kind (dinners, say) on one slot. Days off and meals skipped before are jumped over. If the last one runs off the end, a day is added. Nothing is dropped, so the shopping list doesn't change and keeps its ticks.
- Moving to a day that already has that meal swaps the two. Meals on past days, or already cooked, can't be changed.
- **Use within X days:** a short built-in list (fresh meat and fish 3 days, salad leaves and soft herbs 4, mushrooms, broccoli and green beans 5, tomatoes and cucumber 6), counted from the plan's first day. Open question 4 still needs agreeing.
- Only meals that a skip or move pushed past their food's last good day are moved earlier or nudged. Meals planned late to begin with are left for the planner to get right.
- The nudge on Tonight: "Your chicken needs using by Saturday. Move the chicken & veg traybake earlier, freeze it, or let it go."

---

### 3.9 Prep reminders

**What it does:** reminds the user about steps that must happen ahead of time: soak chickpeas overnight, defrost chicken, marinate the day before.

**Phase 1 approach: a calendar file, plus Tonight's menu.**
- From the plan, the user taps **Add reminders to my calendar**.
- Forkcast creates a calendar file (an `.ics` file) containing every prep reminder in the plan, at the right times.
- The user opens it, and it adds the reminders to Google Calendar (or Apple / Outlook calendar). Their phone then alerts them as it would for any calendar event.
- The same reminders show on the Tonight's menu card.

**Why this and not phone notifications:** sending notifications from a web app is possible but awkward, especially on iPhone, where it only works after the user adds the site to their home screen. A calendar file is simple, works on every phone, and worked well in the earlier Forkcast version.

**Limitation (accepted for phase 1):** the calendar file is a one-off copy. If meals are skipped or moved, the reminders already in the calendar don't update. The user can download a new file, but the old reminders stay unless they delete them. Tonight's menu always shows the up-to-date reminders.

---

### 3.10 Unit conversion

Needed by link import, the shopping list and cook mode.

- Converts cups, tablespoons, teaspoons, ounces, pounds and similar into grams or millilitres.
- Converting cups to grams depends on the ingredient (a cup of flour weighs much less than a cup of sugar), so conversions are ingredient-specific.
- Aisling has already built unit conversion in an earlier local version; this should be reused or used as a reference.

---

## 4. Edge cases

| Situation | What Forkcast does |
|---|---|
| **Mixed units** (one recipe says "1 cup rice", another "200 g rice") | Convert both to grams using an ingredient-specific conversion, then add. If no conversion is known, list them as separate lines ("1 cup rice" and "200 g rice") rather than guess. |
| **Countable vs weighed** ("2 onions" and "150 g onion") | Convert to the unit you buy in (onions), using a typical weight per item, and round up. |
| **Vague quantities** ("a pinch of salt", "oil for frying", "to taste") | Treat as pantry items: show in the pantry check, never as an amount to buy. |
| **Link import fails** (site blocks it, page isn't a recipe, or the result is garbled) | Say so plainly ("We couldn't read that page"), keep the link, and offer: paste the recipe text instead, or use the guided add. Never save a half-broken recipe silently. |
| **Link import is partial** (e.g. no servings or no quantities) | Show what was found and ask only the missing questions. |
| **Spoonacular nutrition gaps** (missing or partial nutrition data) | Still allow the recipe. For balance, fall back to a rough guess from the main ingredients. Never show nutrition numbers as exact. |
| **Spoonacular is down or the daily limit is reached** | Plans can still be built from starter recipes and My Recipes. Search shows a friendly "try again later" message. |
| **Skipped meal** | Plan stretches; perishable meals move earlier; nudge if something will go off (see 3.8). |
| **Several skipped meals in a row** | Same rules; if food will clearly go off, the nudge suggests cooking it anyway, freezing it, or letting it go. |
| **Ingredient forgotten while shopping** | It stays on the list, unticked. In cook mode Forkcast shows it as "not bought yet" so the user isn't surprised. |
| **Already have something on the list** | "Actually, I have this at home" moves it to Pantry. |
| **Pantry is wrong** (says rice is there, it isn't) | On the list: **Add to list** under "Double-check your pantry goods" moves it onto the list. At home: mark it **Ran out**. |
| **Something runs out and no plan needs it** | Nothing is added to the list. It stays under Run out in Pantry, so the user can still see it in the shop and tap **Add to list** if they want. |
| **A Keep stocked item runs out** (milk, coffee) | Goes on the next shopping list straight away, plan or no plan. |
| **Pantry amount is too small for the plan** | Goes on the list with "You have about X". |
| **Some used for an off-plan meal** | Amounts are rough estimates and never shown as exact. User fixes with Run out or "I'm actually out". |
| **Plan for a different number of people than the recipe** | All quantities scale from per-person amounts. Counted items round up (you can't buy half an egg). |
| **Not enough suitable recipes** (strict diet, little equipment, small My Recipes) | From My recipes: before making the plan, ask how to fill the other days: **New ideas** (recommended: yours first, then just enough new ones), **Repeat my favourites**, or **Make a shorter plan** so nothing repeats (decided 7 December 2026, replacing "repeat and say so"). The first plan from getting started still repeats our starter recipes and says so. From Search new recipes or A mix, repeats are still noted on the plan. If none fit a meal, leave it out and suggest Search new recipes, A mix or changing Settings. |
| **Recipe search not working** (Spoonacular down or no signal) | New plan asks before making the plan: **Make the plan with my recipes** (says whether you have enough) or **Try again**. |
| **Recipe needs equipment the user doesn't have** | Left out of plans; marked in search. |
| **User changes diet or equipment mid-plan** | Current plan stays as it is; new settings apply to the next plan. |
| **Planned meal is no longer wanted after shopping** | Plan is locked, but the user can move it to another day or skip it. |
| **No internet in the shop** | The shopping list keeps working offline; ticks are saved on the phone and sync when back online. The list and shopping mode say so in a calm cream note (not warning red): "No signal. Keep ticking: your list is saved on your phone and catches up when you're back online." |
| **Empty pantry** | "Your pantry is empty": the cupboard things you tick off when you shop land here by themselves. Two buttons, **Fill in lots at once** and **Add one thing**, and a "Why fill it in?" box. |

---

## 5. Scope

### In scope for phase 1
- Google sign-in
- Onboarding: dietary needs, kitchen equipment, default number of people
- Starter recipes (26, written by us, for every meal and diet)
- Recipe search (Spoonacular), marked Premium, with no paywall yet
- My Recipes: save from search, import from link, paste/type, guided add
- Planner: 3 to 14 days, people, meals, recipe source, per-plan diet filter, swap meals
- Shopping list: combined, converted quantities, pantry check, tick off, "I have this at home", works offline
- This week's shop and Pantry, including "Run out"
- Cook mode with step-by-step screens and the leftovers check
- Tonight's menu home screen with nudges
- Skipped meals that stretch the plan
- Prep reminders through a downloadable calendar file and on Tonight's menu
- Unit conversion

### Out of scope for phase 1 (later)
- Voice input for adding recipes (shown as "Coming soon")
- Cookidoo connection (no known public way to connect; needs investigating)
- Live calendar sync (reminders that update when the plan changes)
- Phone push notifications
- Sharing plans or lists with other people (household members, friends)
- A native iPhone or Android app
- Better recipe guidance for less confident cooks
- Budgets, prices, or online grocery ordering
- Exact calorie or macro tracking
- Tracking real expiry dates

### To check later (noted December 2026)
- **Test how the shopping list adds amounts together** on tricky cases: mixed units (g and kg, cups and ml, spoons and ml), real Spoonacular and My Recipes recipes (not just the sample ones), and plans for more or fewer than 2 people.
- **Pantry in tabs?** Maybe show the pantry's groups as tabs across the top, like shopping mode, so it's quicker to see what's at home. Kept as one scrolling page for now.

---

## 6. Decisions made

| Question | Decision |
|---|---|
| Spoonacular's free daily limit | About 50 points a day for the whole app, and recipes can only be kept for an hour. So: starter recipes written by us (26 since 11 December 2026), link import done by Forkcast itself, and Spoonacular only for search, marked Premium (no paywall yet, as Forkcast is a class demo). |
| Shopping without signal | The shopping list must work offline in the shop |
| Calendar reminders going stale after a skip | Acceptable for phase 1 |
| Sign-in | No sign-in to get started, see a sample plan and its shopping list. Sign in with Google to add recipes, to use Pantry and Account (Settings), and to save the list. Getting started ends with **Log in to add recipes** or **See sample plan**. Signing out goes to the landing page. See 3.1 (decided 8 December 2026). |
| Plan lock | The plan is locked once shopping starts (meals can move or be skipped, not swapped) |
| What "balanced" means | General macros (protein, carbs, fat) in the right rough combination, not exact targets |

## 7. Open questions

1. ~~**Backend choice:**~~ Decided: Supabase for accounts and data.
2. **Spoonacular recipe quality:** are the recipes good enough, or will plans lean mostly on My Recipes?
3. **Link import reliability:** which sites does Aisling use most (BBC Good Food, others)? We should test those early.
4. **Perishables list:** how many days does each type of fresh food last? A simple built-in list needs agreeing.
5. **Pantry amounts:** which items need an amount tracked, and which are just "have it / don't"?
6. **Earlier work:** where does the old unit conversion code live, and can it be reused as is?
7. **Cookidoo:** is it worth investigating early, given Aisling uses it a lot?
8. ~~**Growth:**~~ Decided: Spoonacular's free limit won't stretch to many users, so search is Premium and everything else works without it.
9. ~~**Sign-in:**~~ Decided (December 2026): see 3.1, "When people sign in".
