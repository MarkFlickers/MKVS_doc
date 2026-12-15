import assert from "node:assert/strict"
import test from "node:test"
import type { QuartzPluginData } from "../plugins/vfile"
import type { FullSlug } from "../util/path"
import { isGlossaryArticle, labReferences } from "./MkvsGlossaryLabs"

const term = "glossary/build-target" as FullSlug

function page(slug: string, title: string, links = [term]): QuartzPluginData {
  return { slug, frontmatter: { title, tags: [] }, links } as unknown as QuartzPluginData
}

test("Список применений предназначен только для статей глоссария", () => {
  assert.ok(isGlossaryArticle(term))
  for (const slug of [undefined, "glossary/index", "lab01/01-main", "index"]) {
    assert.ok(!isGlossaryArticle(slug))
  }
})

test("Повторные упоминания дают одну строку, разделы упорядочены по номеру работы и заголовку", () => {
  const first = page("lab02/main", "2. Основная часть", [term, term])
  const pages = [
    page("lab10/01-main", "1. Введение"),
    page("lab02/extra", "10. Приложение"),
    first,
    page("lab02/index", "Лабораторная работа 02. Название"),
    first,
  ]
  assert.deepEqual(
    labReferences(term, pages).map(([, { lab, label }]) => [lab, label]),
    [
      [2, "Титульная страница"],
      [2, "Основная часть"],
      [2, "Приложение"],
      [10, "Введение"],
    ],
  )
})

test("Служебные страницы, другие термины и разделы без ссылки не попадают в список", () => {
  assert.deepEqual(
    labReferences(term, [
      page("glossary/cmake", "CMake"),
      page("index", "МКВС"),
      page("lab01/intro", "Введение", []),
      { ...page("lab03/draft", "Черновик"), unlisted: true },
    ]),
    [],
  )
})
