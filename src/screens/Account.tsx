import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { PeopleStepper } from '../components/PeopleStepper'
import { StickyNote } from '../components/StickyNote'
import { signOut, type Account } from '../data/account'
import { updatePreferences, usePreferences } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './Account.css'

/**
 * Account, the last tab: your settings (your answers from getting started: people, diet, kitchen)
 * and who you're signed in as. Changes save as you tap. Plans you've already made keep their own
 * number of people.
 */
export function AccountScreen({ user }: { user: Account['user'] }) {
  const prefs = usePreferences()
  return (
    <main className="screen settings has-tab-bar">
      <header className="settings__header">
        <h1 className="screen-title">Account</h1>
        <p className="body muted">Changes save straight away. Plans you've already made stay as they are.</p>
      </header>

      <section className="settings__group" aria-labelledby="settings-people">
        <h2 className="label" id="settings-people">
          Cooking for
        </h2>
        <PeopleStepper value={prefs.people} onChange={(people) => updatePreferences({ people })} />
      </section>

      <section className="settings__group" aria-labelledby="settings-diet">
        <h2 className="label" id="settings-diet">
          What you eat
        </h2>
        <div className="settings__card">
          <DietChips value={prefs.diet} onChange={(diet) => updatePreferences({ diet })} label="Dietary needs" />
          <AvoidField value={prefs.avoid} onChange={(avoid) => updatePreferences({ avoid })} />
        </div>
      </section>

      <section className="settings__group" aria-labelledby="settings-kitchen">
        <h2 className="label" id="settings-kitchen">
          Your kitchen
        </h2>
        <div className="settings__card">
          <EquipmentChips
            value={prefs.equipment}
            onChange={(equipment) => updatePreferences({ equipment })}
            label="Kitchen equipment"
          />
        </div>
      </section>

      {user && (
        <section className="settings__group" aria-labelledby="settings-account">
          <h2 className="label" id="settings-account">
            Signed in as
          </h2>
          <div className="settings__card">
            <p className="item">{user.name}</p>
            {user.email && user.email !== user.name && <p className="small muted">{user.email}</p>}
            <Button onClick={() => void signOut().then(() => navigate('about'))}>Sign out</Button>
          </div>
        </section>
      )}

      <StickyNote title="Coming soon">Reminders will live here too.</StickyNote>
    </main>
  )
}
