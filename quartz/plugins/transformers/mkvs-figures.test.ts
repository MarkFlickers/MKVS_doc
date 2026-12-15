import test from "node:test"
import assert from "node:assert/strict"
import { fromHtml } from "hast-util-from-html"
import { markFigures } from "./mkvs-figures"

function properties(html: string) {
  const tree = fromHtml(html, { fragment: true })
  markFigures(tree)
  const link = tree.children[0]
  assert.ok(link.type === "element")
  return link.properties
}

test("рисунок открывается по ссылке без всплывающей копии и скачивания", () => {
  for (const href of ["../lab01/img/fig.png", "../lab02/img/fig.svg"]) {
    const attrs = properties(`<a href="${href}"><img src="${href}" alt="Рисунок"></a>`)
    assert.equal(attrs.dataNoPopover, "true")
    assert.equal(attrs.dataRouterIgnore, true)
    assert.equal(attrs.href, href)
    assert.equal(attrs.download, undefined)
  }
})

test("ссылки на статьи и текстовые ссылки на изображения сохраняют подсказки", () => {
  for (const html of [
    '<a href="glossary/elf">ELF</a>',
    '<a href="lab02"><img src="logo.png"></a>',
    '<a href="fig.svg">Схема</a>',
  ]) {
    const attrs = properties(html)
    assert.equal(attrs.dataNoPopover, undefined)
    assert.equal(attrs.dataRouterIgnore, undefined)
  }
})
