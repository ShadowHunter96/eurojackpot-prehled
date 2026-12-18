import './site-nav.css'

export type SitePage = 'eurojackpot' | 'slevy' | 'letenky'

// Paths relative to the site root; every page lives in its own folder (the overview in the root).
const PAGES: { id: SitePage; path: string; title: string; description: string }[] = [
  { id: 'eurojackpot', path: '', title: 'Eurojackpot přehled', description: 'Výsledky losování a statistiky čísel' },
  { id: 'slevy', path: 'supermarkety-slevy/', title: 'Slevy v supermarketech', description: 'Nejlevnější akce v Lidlu, Kauflandu a dalších' },
  { id: 'letenky', path: 'letenky/', title: 'Letenky z Prahy', description: 'Nejlevnější jednosměrné lety do 300 Kč' },
]

// Sites that live in their own repositories, linked by their full address.
const EXTERNAL_PAGES = [
  { url: 'https://shadowhunter96.github.io/hlidani-bot/', title: 'Hlídání bot', description: 'Cena a sklad tenisek ve velikosti 43' },
]

type Props = {
  current: SitePage
  /** Relative path from the current page to the site root, such as './' or '../'. */
  root: string
}

/** Links between the site's pages, shown in every page's footer. */
export function SiteNav({ current, root }: Props) {
  return (
    <nav className="site-nav" aria-label="Další stránky">
      <span className="site-nav-label">Další stránky</span>
      <ul>
        {PAGES.map((page) => (
          <li key={page.id}>
            {page.id === current ? (
              <span className="site-nav-link is-current" aria-current="page">
                <strong>{page.title}</strong>
                <span>{page.description}</span>
              </span>
            ) : (
              <a className="site-nav-link" href={`${root}${page.path}`}>
                <strong>{page.title} <span aria-hidden="true">→</span></strong>
                <span>{page.description}</span>
              </a>
            )}
          </li>
        ))}
        {EXTERNAL_PAGES.map((page) => (
          <li key={page.url}>
            <a className="site-nav-link" href={page.url}>
              <strong>{page.title} <span aria-hidden="true">→</span></strong>
              <span>{page.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
