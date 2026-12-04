import { Button, ButtonLink } from '../components/Button'
import { StickyNote } from '../components/StickyNote'
import { signOut, type Account } from '../data/account'

/** Settings: for now, who you're signed in as and a way to sign out. */
export function Settings({ user }: { user: NonNullable<Account['user']> }) {
  return (
    <main className="screen sign-in">
      <h1 className="screen-title">Settings</h1>
      <section className="sign-in-card" aria-label="Your account">
        <p className="label">Signed in as</p>
        <p className="item">{user.name}</p>
        {user.email && user.email !== user.name && <p className="small muted">{user.email}</p>}
        <Button onClick={() => void signOut()}>Sign out</Button>
      </section>
      <StickyNote title="More coming soon">Reminders, your diet and your kitchen equipment will live here.</StickyNote>
      <ButtonLink to="tonight">Back to tonight</ButtonLink>
    </main>
  )
}
