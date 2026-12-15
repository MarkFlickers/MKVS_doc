import type { QuartzPluginData } from "../plugins/vfile"
import { resolveRelative, simplifySlug, type FullSlug } from "../util/path"
import type { QuartzComponent } from "./types"

export function isGlossaryArticle(slug?: string) {
  return !!slug?.startsWith("glossary/") && slug !== "glossary/index"
}

// Quartz собирает прямые ссылки и вставки определений в links исходной страницы.
export function labReferences(term: FullSlug, files: QuartzPluginData[]) {
  const target = simplifySlug(term)
  const pages = new Map<FullSlug, { lab: number; title: string; label: string }>()
  for (const { slug, links, unlisted, frontmatter } of files) {
    if (!slug || unlisted || !frontmatter?.title || !links?.includes(target)) continue
    const match = /^lab(\d+)\/(.+)$/.exec(slug)
    if (!match) continue
    const lab = Number(match[1])
    const title = match[2] === "index" ? "" : frontmatter.title
    const label = title ? title.replace(/^\d+\.\s+/, "") : "Титульная страница"
    pages.set(slug, { lab, title, label })
  }
  return [...pages].sort(
    ([, a], [, b]) => a.lab - b.lab || a.title.localeCompare(b.title, "ru", { numeric: true }),
  )
}

const GlossaryLabs: QuartzComponent = ({ fileData, allFiles }) => {
  const term = fileData.slug
  if (!term || !isGlossaryArticle(term)) return null
  const references = labReferences(term, allFiles)
  if (!references.length) return null

  return (
    <nav class="mkvs-glossary-labs" aria-labelledby="glossary-labs-heading">
      <h2 id="glossary-labs-heading">Применение в лабораторных работах</h2>
      <ul>
        {references.map(([slug, { lab, label }]) => (
          <li key={slug}>
            <a class="internal" href={resolveRelative(term, slug)} data-slug={slug}>
              ЛР{lab}. {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

GlossaryLabs.displayName = "MkvsGlossaryLabs"
export default GlossaryLabs
