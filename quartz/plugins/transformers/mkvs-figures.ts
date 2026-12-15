import type { Root } from "hast"
import { visit } from "unist-util-visit"
import type { QuartzTransformerPlugin } from "../types"

// Рисунок уже виден в тексте. Для ссылки на тот же файл не нужны
// ни миниатюра при наведении, ни предварительная загрузка роутером.
export function markFigures(tree: Root) {
  visit(tree, "element", (link) => {
    if (link.tagName !== "a" || link.children.length !== 1) return
    const image = link.children[0]
    if (image.type !== "element" || image.tagName !== "img") return
    const src = image.properties.src
    if (typeof src !== "string" || !src || link.properties.href !== src) return

    link.properties.dataNoPopover = "true"
    link.properties.dataRouterIgnore = true
  })
}

export const MkvsFigures: QuartzTransformerPlugin = () => ({
  name: "MkvsFigures",
  htmlPlugins: () => [() => markFigures],
})
