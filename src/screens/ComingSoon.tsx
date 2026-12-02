import { ButtonLink } from '../components/Button'
import { StickyNote } from '../components/StickyNote'

/** Stands in for screens we haven't built yet, so every button and tab goes somewhere. */
export function ComingSoon({ title, withTabBar }: { title: string; withTabBar: boolean }) {
  return (
    <main className={`screen coming-soon ${withTabBar ? 'has-tab-bar' : ''}`.trim()}>
      <h1 className="screen-title">{title}</h1>
      <StickyNote title="Still in the oven">We're still building this screen. Check back soon.</StickyNote>
      {!withTabBar && <ButtonLink to="tonight">Back to tonight</ButtonLink>}
    </main>
  )
}
