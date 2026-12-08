import { signIn } from '../data/account'
import { Button } from './Button'
import './SignIn.css'

type SignInCardProps = {
  title: string
  text: string
  /** Says what signing in does here: "Sign in to save your plan". */
  action?: string
}

/** Asks you to sign in with Google. The button is the main action wherever this card shows. */
export function SignInCard({ title, text, action = 'Sign in with Google' }: SignInCardProps) {
  return (
    <section className="sign-in-card" aria-label={title}>
      <h2 className="sign-in-card__title">{title}</h2>
      <p className="body">{text}</p>
      <Button variant="primary" onClick={() => void signIn()}>
        {action}
      </Button>
      <p className="small muted">We use your Google account to sign you in. Nothing is posted anywhere.</p>
    </section>
  )
}

const tabWords: Record<string, { title: string; what: string }> = {
  recipes: { title: 'My recipes', what: 'your recipes' },
  list: { title: 'Shopping list', what: 'your shopping list' },
  shop: { title: 'Shopping list', what: 'your shopping list' },
  pantry: { title: 'Pantry', what: 'your pantry' },
  account: { title: 'Account', what: 'your account and settings' },
}

/** Stands in for a tab that needs you signed in. Making a plan never does. */
export function SignInScreen({ tab, withTabBar }: { tab: string; withTabBar: boolean }) {
  const words = tabWords[tab] ?? { title: 'Forkcast', what: 'this' }
  return (
    <main className={`screen sign-in ${withTabBar ? 'has-tab-bar' : ''}`.trim()}>
      <h1 className="screen-title">{words.title}</h1>
      <SignInCard
        title={`Sign in to see ${words.what}`}
        text="Make a plan first if you like: no sign-in needed for that. Sign in to keep it and to use your recipes, list and pantry."
      />
    </main>
  )
}
