import { resolveRelative, simplifySlug } from "../util/path"
import { isGlossaryArticle } from "./MkvsGlossaryLabs"
import type { QuartzComponent } from "./types"

const Backlinks: QuartzComponent = ({ fileData, allFiles }) => {
  const current = fileData.slug
  if (!current || isGlossaryArticle(current)) return null

  const target = simplifySlug(current)
  const items = allFiles.flatMap(({ slug, links, unlisted, frontmatter }) => {
    if (!slug || unlisted || !links?.includes(target)) return []
    return (
      <li key={slug}>
        <a href={resolveRelative(current, slug)} class="internal">
          {frontmatter?.title ?? slug}
        </a>
      </li>
    )
  })
  if (!items.length) return null

  return (
    <details class="backlinks">
      <summary>
        <h3>Обратные ссылки</h3>
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>
      <ul>{items}</ul>
    </details>
  )
}

Backlinks.displayName = "MkvsBacklinks"
export default Backlinks
