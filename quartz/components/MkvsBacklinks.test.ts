import assert from "node:assert/strict"
import test from "node:test"
import { render } from "preact-render-to-string"
import Backlinks from "./MkvsBacklinks"
import type { QuartzComponentProps } from "./types"

function markup(slug: string, target: string) {
  const props = {
    fileData: { slug },
    allFiles: [
      { slug: "lab01/01-main", links: [target, target], frontmatter: { title: "Текст работы" } },
      { slug: "lab01/draft", links: [target], unlisted: true },
      { slug: "lab02/02-main", links: ["lab02/"] },
    ],
  } as unknown as QuartzComponentProps
  return render(Backlinks(props))
}

test("обратные ссылки изначально свёрнуты, у каждой видимой страницы одна строка", () => {
  const html = markup("lab01/index", "lab01/")
  assert.match(html, /^<details class="backlinks"><summary>/)
  assert.match(html, /<h3>Обратные ссылки<\/h3>/)
  assert.match(html, /href="\.\.\/lab01\/01-main".*>Текст работы<\/a>/)
  assert.equal(html.match(/<li>/g)?.length, 1)
  assert.doesNotMatch(html, /draft/)
})

test("на странице без ссылок и в статье глоссария нет пустой кнопки", () => {
  assert.equal(markup("lab03/index", "lab01/"), "")
  assert.equal(markup("glossary/cmake", "glossary/cmake"), "")
})
