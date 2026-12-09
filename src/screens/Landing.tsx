import { GinghamStrip } from '../components/Gingham'
import { signIn, useAccount } from '../data/account'
import { Link } from '../navigation/Link'
import logo from '../logo.svg'
import './Landing.css'

// The landing page (docs/landing-page.md), from the mock-up in project files. It's what someone new
// sees at the main address. "Get started" leads to the getting-started questions and a first plan,
// with no sign-in needed until the shopping list.

const week = [
  {
    img: 'recipes',
    when: 'Sunday',
    title: 'Pick from dishes you know',
    text: 'Your favourite recipes live here. Add one by pasting a link.',
    alt: 'My recipes: starter recipes like chickpea and spinach curry and tomato and red lentil soup, with an Add a recipe button.',
  },
  {
    img: 'plan',
    when: 'Sunday, two minutes later',
    title: 'Your week, planned',
    text: "A dinner for every day you'll cook, using up fresh food before it goes off.",
    alt: 'Your plan: a dinner for each day from Saturday to Friday, with prep notes like soak the chickpeas the night before.',
  },
  {
    img: 'list',
    when: 'Sunday evening',
    title: 'One list, minus what you have',
    text: "One shopping list for all your meals. It asks once what's in your cupboard, then leaves it off.",
    alt: 'Shopping list for the week: 21 things to buy, with a note asking you to check whether you already have basmati rice, risotto rice and spaghetti at home.',
  },
  {
    img: 'shopping',
    when: 'Monday, at the shop',
    title: 'One shop for the week',
    text: 'Shopping mode goes aisle by aisle. Tick things off as they go in the trolley.',
    alt: 'Shopping mode in the fruit and veg section: baby potatoes and spinach ticked off, with buttons for Finish shopping and Next: Meat and fish.',
  },
  {
    img: 'pantry',
    when: 'Back home',
    title: "Knows what's at home",
    text: "Your pantry keeps track for you. Tap Ran out when something's finished and it's ready for your next list.",
    alt: 'Pantry screen: five things at home, like basmati rice and curry paste, each with a Ran out button.',
  },
  {
    img: 'reminder',
    when: 'Thursday, 9 pm',
    title: 'A nudge at the right time',
    text: 'Prep reminders land in the calendar you already use.',
    alt: "Phone lock screen at 9 pm on Thursday with a reminder: prep, soak the chickpeas for Friday's curry.",
  },
]

const faqs: [string, string][] = [
  [
    'How is this different from a meal kit like HelloFresh?',
    "There are no boxes and nothing to order days ahead. Forkcast plans with the dishes you know and what's already at home, and you shop wherever you like. That means less planning and less waste, without paying for a box.",
  ],
  [
    'Will it help me eat healthier?',
    "Most of us know what we should be eating. What gets in the way is time and headspace, not willpower. Cooking at home is usually healthier than takeaway or ready meals, and Forkcast makes it the easy option: your week is planned, the ingredients are in, and the prep is remembered for you. It doesn't tell you what's healthy. It helps you eat the way you already want to.",
  ],
  [
    'Is it a diet app or a meal plan?',
    "No. Forkcast won't tell you what to eat or which diet to follow. You choose the dishes: your own recipes, or ones you add. It just makes it easier to stick to the food you already know is good for you, by planning your week, writing the shopping list and keeping track of what's in your kitchen. If you don't eat meat or have an allergy, tell it once and it plans around that.",
  ],
  [
    'Does it count calories or nutrition?',
    "No. There are no calories, macros or nutrition scores, and it isn't a nutritionist. It just makes it easier to cook your own meals at home.",
  ],
  [
    'I always follow a recipe. Is it for me?',
    "Yes, it's made for that. Every meal comes with its recipe: your own favourites, or one of our simple starter recipes. Forkcast does the planning and the list, so you only have to cook.",
  ],
  [
    'Does it help if I have ADHD?',
    "It was designed with ADHD in mind. One small decision at a time, reminders at the moment you need them, and a plan that doesn't fall apart when a day goes wrong.",
  ],
  [
    'What if I skip a night, or a few?',
    "That's normal. Tap Skip tonight and the plan moves along. Food that needs using comes first, so less goes to waste. No guilt, no starting over.",
  ],
  [
    'Can I add my own recipes?',
    'Yes. Paste a link from a recipe website and Forkcast keeps it with the dishes you know. You can also search for new ones.',
  ],
  [
    'Do I need an account?',
    "Not to try it. Answer a few questions and you get a plan and a shopping list straight away. To keep them, sign in with Google. Forkcast never asks to see your calendar or your email.",
  ],
  ['Does it cost anything?', 'No, Forkcast is free to use.'],
]

function GetStarted() {
  return (
    <Link to="welcome" className="landing__btn">
      Get started
    </Link>
  )
}

export function Landing() {
  const account = useAccount()
  return (
    <div className="landing">
      <GinghamStrip />
      <header className="landing__wrap landing__top">
        <span className="landing__brand">
          <img src={logo} alt="" />
          <span className="landing__word">Forkcast</span>
        </span>
        {account.available && !account.user && (
          <button
            type="button"
            className="text-link"
            onClick={() => {
              // Google brings you back to the address you left from: make that home, not /about.
              window.history.replaceState(null, '', '/')
              void signIn()
            }}
          >
            Sign in
          </button>
        )}
      </header>

      <main>
        <div className="landing__wrap landing__hero">
          <div className="landing__hero-copy">
            <p className="landing__tagline">Think less. Eat better.</p>
            <h1 className="landing__h1">Healthy and homemade, without the homework.</h1>
            <p className="landing__sub">
              For busy people who love cooking but struggle with all the planning it takes to get there. Forkcast saves
              the dishes you know, plans your meals in one tap and puts your shopping list together in seconds. It keeps
              track of what's in your kitchen so nothing goes to waste, and reminds you when to prep.
            </p>
            <div className="landing__cta">
              <GetStarted />
              <span className="landing__small">Free. Works in your phone's browser, nothing to install.</span>
            </div>
          </div>
          <div className="landing__stage">
            <div className="landing__phone">
              <img
                src="/landing/tonight.webp"
                alt="Forkcast's Tonight screen: chickpea and spinach curry at 7:30 pm, a Start cooking button and a reminder to move the beef to the fridge before bed."
              />
            </div>
            <div className="landing__note">
              <b>
                We do the thinking.
                <br />
                You do the cooking.
              </b>
            </div>
          </div>
        </div>

        <section className="landing__section landing__band" aria-labelledby="landing-week">
          <div className="landing__wrap">
            <h2 className="landing__h2" id="landing-week">
              Make homemade meals easier than takeaway
            </h2>
            <p className="landing__lead">You make a few choices on Sunday. Forkcast takes care of the rest.</p>
            <ol className="landing__week">
              {week.map((w) => (
                <li key={w.img}>
                  <div className="landing__phone">
                    <img src={`/landing/${w.img}.webp`} alt={w.alt} loading="lazy" />
                  </div>
                  <span className="landing__when">{w.when}</span>
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing__section landing__cloth" aria-labelledby="landing-why">
          <div className="landing__wrap">
            <h2 id="landing-why" className="landing__h2 landing__cloth-title">
              Be kind to yourself at dinnertime
            </h2>
            <div className="landing__promises">
              <div className="landing__promise">
                <h3>Less planning</h3>
                <p>
                  No more deciding every evening. Forkcast remembers the dishes you know and turns them into a week of
                  dinners in a few taps.
                </p>
              </div>
              <div className="landing__promise">
                <h3>Less waste</h3>
                <p>
                  It knows what's at home, so you buy only what's missing. It tells you when something needs using up,
                  and the plan uses it first.
                </p>
              </div>
              <div className="landing__promise">
                <h3>Easier homemade food</h3>
                <p>
                  You know what you want to eat. Forkcast keeps the ingredients in and the prep on track, so a
                  home-cooked meal wins over takeaway.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing__section landing__band" aria-labelledby="landing-faq">
          <div className="landing__wrap">
            <h2 className="landing__h2" id="landing-faq">
              Questions
            </h2>
            <div className="landing__faq">
              {faqs.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="landing__closing-band">
          <div className="landing__wrap landing__closing">
            <h2 className="landing__h2">Think less. Eat better.</h2>
            <p className="landing__sub">Less planning, less waste, and homemade food that's easier to make.</p>
            <GetStarted />
          </div>
        </div>
      </main>

      <footer className="landing__footer">
        <div className="landing__wrap landing__foot">
          <span className="landing__brand landing__brand--small">
            <img src={logo} alt="" />
            <b>Forkcast</b>
          </span>
        </div>
      </footer>
      <GinghamStrip />
    </div>
  )
}
