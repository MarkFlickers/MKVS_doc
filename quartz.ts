import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { registerCondition } from "./quartz/plugins/loader/conditions"
import { readFileSync } from "fs"
import { join } from "path"
import { CustomOgImages, CustomOgImagesEmitterName } from "@quartz-community/og-image"
import type { QuartzComponent } from "./quartz/components/types"
import { PageTypeDispatcher } from "./quartz/plugins/pageTypes/dispatcher"
import { MkvsDownload } from "./quartz/plugins/transformers/mkvs-download"
import { MkvsFigures } from "./quartz/plugins/transformers/mkvs-figures"
import { MkvsStatus } from "./quartz/plugins/transformers/mkvs-status"
import { MkvsResources } from "./quartz/plugins/emitters/mkvs-resources"
import TocCollapse from "./quartz/components/MkvsTocCollapse"
import Explorer from "./quartz/components/MkvsExplorer"
import Search from "./quartz/components/MkvsSearch"
import SidebarToggle from "./quartz/components/MkvsSidebarToggle"
import Glossary from "./quartz/components/MkvsGlossary"
import GlossaryBack from "./quartz/components/MkvsGlossaryBack"
import GlossaryLabs, { isGlossaryArticle } from "./quartz/components/MkvsGlossaryLabs"
import MobileBar from "./quartz/components/MkvsMobileBar"
import Toolchain from "./quartz/components/MkvsToolchain"
import PrevNext from "./quartz/components/MkvsPrevNext"
import MkvsFooter from "./quartz/components/MkvsFooter"
import OgImage from "./quartz/components/MkvsOgImage"
import FolderContent from "./quartz/components/MkvsFolderContent"

registerCondition("outside-glossary-article", ({ fileData }) => !isGlossaryArticle(fileData.slug))
const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()

// Подвал: год и версия сайта рядом со ссылкой на репозиторий (MkvsFooter.tsx).
// Обе цифры правятся здесь и вместе — при выпуске новой редакции пособий.
const Footer = MkvsFooter({
  year: 2026,
  version: "1.0",
  links: { Репозиторий: "https://github.com/MarkFlickers/MKVS_doc" },
})

// Штатные компоненты Quartz дополняются своими надстройками.
// Все они ничего не меняют в самих плагинах — только добавляют поведение
// поверх готовой разметки, чтобы обновление плагинов ничего не ломало.
for (const pageLayout of [layout.defaults, ...Object.values(layout.byPageType)]) {
  // Кнопка сворачивания левой колонки — первой в верхней панели,
  // левее переключателя темы (он приходит из конфига с priority 20).
  //
  // Следом, последней в разметке, — кнопка «Назад» статьи глоссария: в панели
  // она уходит на отдельную строку под кнопку Проводника. На остальных
  // страницах компонент ничего не рисует.
  if (pageLayout.header?.length && !pageLayout.header.includes(SidebarToggle)) {
    pageLayout.header = [SidebarToggle, ...pageLayout.header, GlossaryBack]
  }

  // Надстройки к левой колонке: Проводник (подсветка текущей страницы и
  // её родителей, ссылка на титульную первой строкой дерева) и поиск (путь и
  // число совпадений в карточке, листание совпадений в превью, переход к
  // нужному вхождению).
  if (pageLayout.left?.length && !pageLayout.left.includes(Explorer)) {
    pageLayout.left = [...pageLayout.left, Explorer, Search]
  }

  // Сворачивание разделов и подсветка текущего раздела в оглавлении.
  if (pageLayout.right?.length && !pageLayout.right.includes(TocCollapse)) {
    pageLayout.right = [...pageLayout.right, TocCollapse]
  }

  // Кнопки «Предыдущее/Следующее» — первыми под текстом страницы, до
  // компонентов-невидимок ниже. Раскладка afterBody выводит их сразу за
  // разделительной чертой в подвале статьи (components/frames/DefaultFrame.tsx).
  if (!pageLayout.afterBody?.includes(PrevNext)) {
    pageLayout.afterBody = [PrevNext, GlossaryLabs, ...(pageLayout.afterBody ?? [])]
  }

  // Подвал — свой вместо штатного (плагин выключен в quartz.config.yaml).
  // Массив не дополняется на месте, а собирается заново: типы страниц делят с
  // раскладкой по умолчанию один и тот же массив footer (config-loader.ts), и
  // push в него добавил бы подвал по разу на каждый тип.
  if (!pageLayout.footer?.includes(Footer)) {
    pageLayout.footer = [...(pageLayout.footer ?? []), Footer]
  }

  // Подсказки к терминам глоссария. Скрипт нужен в теле любой страницы, а не
  // только там, где есть боковые колонки, поэтому компонент добавляется в
  // afterBody — он присутствует во всех раскладках.
  if (!pageLayout.afterBody?.includes(Glossary)) {
    pageLayout.afterBody = [...(pageLayout.afterBody ?? []), Glossary]
  }

  // Сборка верхней панели на телефоне. Скрипту тоже нужна любая страница,
  // поэтому компонент живёт рядом с глоссарием — в afterBody.
  if (!pageLayout.afterBody?.includes(MobileBar)) {
    pageLayout.afterBody = [...(pageLayout.afterBody ?? []), MobileBar]
  }

  // На страницу загрузки можно перейти через SPA из любого раздела.
  if (!pageLayout.afterBody?.includes(Toolchain)) {
    pageLayout.afterBody = [...(pageLayout.afterBody ?? []), Toolchain]
  }
}

// Плагины Quartz зашивают мобильную границу 800px прямо в свой CSS, а он
// приезжает из npm уже собранным — переменной, которую можно было бы
// подкрутить, там нет. Из-за этого низкий, но широкий экран (телефон в
// альбомной ориентации — примерно 890x400) не получал ни выезжающего дерева
// Проводника, ни мобильного окна поиска: по ширине он «планшет».
//
// Сайт же считает такой экран компактным (mkvs/_breakpoints.scss — граница по
// ширине ИЛИ по высоте). Приводим CSS плагинов к тому же условию: подменяем
// в нём ровно ту строку, которой записан мобильный @media-запрос.
//
// Запросов два: «мобильный» и обратный ему (в CSS поиска им отключается
// колонка предпросмотра). Переводить нужно оба, иначе на низком экране окно
// поиска собралось бы из половинок двух разных раскладок.
//
// Замена намеренно узкая — по точному совпадению целиком. Если плагин
// обновится и запишет запрос иначе, ничего не сломается: подмена просто не
// найдёт что менять, компактный режим на низком экране потеряет выезжающее
// дерево, и об этом скажет предупреждение ниже.
const PLUGIN_MOBILE = "@media all and (max-width: 800px)"
const PLUGIN_NOT_MOBILE = "@media all and not (max-width: 800px)"

// Числа границ здесь НЕ повторяются, а читаются из самих стилей: иначе правка
// в стилях молча разошлась бы с CSS плагинов, и низкий экран вёл бы себя
// по-разному в разных его частях.
function breakpoint(styles: string, name: string): string {
  const prefix = "$" + name + ":"
  const line = styles.split(/\r?\n/).find((row) => row.startsWith(prefix))
  const value = line?.slice(prefix.length).trim().replace(";", "")

  if (!value) {
    throw new Error(
      `[mkvs] В quartz/styles/mkvs/_breakpoints.scss нет границы раскладки ${prefix.slice(0, -1)}. ` +
        "Её читает quartz.ts, чтобы перевести CSS плагинов на то же условие, " +
        "что и стили сайта. Верните переменную или " +
        "поправьте имя здесь.",
    )
  }

  return value
}

// Путь от корня сайта, а не от этого файла: перед запуском конфиг
// перекладывается в quartz/.quartz-cache/transpiled-build.mjs, и относительные
// пути «от себя» ведут не туда. Сборка Quartz и так работает от корня — по
// нему же находится и папка content.
const stylesPath = join(process.cwd(), "quartz", "styles", "mkvs", "_breakpoints.scss")
const customStyles = readFileSync(stylesPath, "utf8")

const narrow = breakpoint(customStyles, "mkvs-narrow")
const short = breakpoint(customStyles, "mkvs-short")

// Граница задана «включительно», поэтому обратное условие начинается со
// следующего пикселя — ровно как $columns в mkvs/_breakpoints.scss.
const next = (value: string) => `${Number.parseInt(value, 10) + 1}px`

const SITE_COMPACT = `@media (max-width: ${narrow}), (max-height: ${short})`
const SITE_COLUMNS = `@media (min-width: ${next(narrow)}) and (min-height: ${next(short)})`

// Счётчик ведётся ПО КАЖДОМУ запросу отдельно. Общий счётчик молчал бы в
// самом опасном случае: upstream переписал один запрос из двух, подмена
// применилась наполовину, и окно поиска на низком экране собралось бы из
// половинок двух разных раскладок.
const patched = new Map<string, number>([
  [PLUGIN_MOBILE, 0],
  [PLUGIN_NOT_MOBILE, 0],
])

function useCompactBreakpoint(component: QuartzComponent) {
  const css = component.css
  if (css === undefined) return

  const patch = (text: string) => {
    let result = text
    for (const [query, replacement] of [
      // Порядок важен: обратный запрос переводим первым, чтобы подмена не
      // зависела от того, окажется ли один запрос подстрокой другого.
      [PLUGIN_NOT_MOBILE, SITE_COLUMNS],
      [PLUGIN_MOBILE, SITE_COMPACT],
    ] as const) {
      if (!result.includes(query)) continue
      patched.set(query, (patched.get(query) ?? 0) + 1)
      result = result.replaceAll(query, replacement)
    }
    return result
  }

  component.css = typeof css === "string" ? patch(css) : css.map(patch)
}

for (const pageLayout of [layout.defaults, ...Object.values(layout.byPageType)]) {
  for (const component of [
    pageLayout.head,
    pageLayout.pageBody,
    ...(pageLayout.header ?? []),
    ...(pageLayout.beforeBody ?? []),
    ...(pageLayout.afterBody ?? []),
    ...(pageLayout.left ?? []),
    ...(pageLayout.right ?? []),
    ...(pageLayout.footer ?? []),
  ]) {
    if (component) useCompactBreakpoint(component)
  }
}

for (const [query, count] of patched) {
  if (count > 0) continue
  console.warn(
    `[mkvs] Запрос «${query}» в CSS плагинов не найден — компактный режим ` +
      "на низком экране соберётся не полностью (выезжающее дерево Проводника, " +
      "мобильное окно поиска). Сверьте PLUGIN_MOBILE/PLUGIN_NOT_MOBILE в " +
      "quartz.ts с тем, что отдают плагины.",
  )
}

// Кнопка «Скачать файлы работы»: служебные атрибуты и размер архива,
// прочитанный с диска. Ссылки на рисунки открывает сам браузер.
// После crawl-links адреса в href и src уже приведены к относительному виду.
config.plugins.transformers = [...config.plugins.transformers, MkvsDownload(), MkvsFigures()]

// Цветные плашки статусов в таблице работ на титульной странице. Плагину
// нужна только готовая таблица, поэтому его место в цепочке не важно.
config.plugins.transformers = [...config.plugins.transformers, MkvsStatus()]

// loadQuartzConfig() уже создал диспетчер по YAML-раскладке. Подменяем его,
// чтобы и HTML страниц, и ресурсы компонентов собирались по изменённой.
config.plugins.emitters = config.plugins.emitters.map((emitter) =>
  emitter.name === "PageTypeDispatcher" ? PageTypeDispatcher(layout) : emitter,
)

// Архивы с файлами работ: собираются из resources/labNN на каждой сборке и
// пишутся прямо в public/ (quartz/util/mkvs-resources.ts). В репозитории их
// нет, поэтому эмиттер обязателен — без него на сайте окажется страница с
// кнопкой, ведущей в никуда.
config.plugins.emitters = [...config.plugins.emitters, MkvsResources()]

// Картинки-превью страниц — без даты и времени чтения (MkvsOgImage.tsx). Убрать
// эту строку плагин не даёт, а свою разметку принимает только целиком, поэтому
// эмиттер пересоздаётся. Опции из quartz.config.yaml он при этом теряет: сейчас
// их там нет, а понадобятся — задавать здесь, рядом с imageStructure. Если
// плагин в конфиге выключат, заменять будет нечего, и он не включится сам.
config.plugins.emitters = config.plugins.emitters.map((emitter) =>
  emitter.name === CustomOgImagesEmitterName
    ? CustomOgImages({ imageStructure: OgImage })
    : emitter,
)

// Список разделов под текстом работы — только названия, в порядке Проводника
// (MkvsFolderContent.tsx). Штатный выводил у строк дату изменения и теги и
// сортировал строки по дате; убрать это плагин не даёт, поэтому подменяется
// тело folder-страницы. Опции плагина из quartz.config.yaml к телу больше не
// относятся. Не найдись плагин — сайт соберётся со штатным списком, с датами,
// и об этом скажет предупреждение.
let folderPageFound = false
config.plugins.pageTypes = config.plugins.pageTypes?.map((pageType) => {
  if (pageType.name !== "FolderPage") return pageType
  folderPageFound = true
  return { ...pageType, body: FolderContent }
})

if (!folderPageFound) {
  console.warn(
    "[mkvs] Тип страницы FolderPage не найден — список разделов под текстом " +
      "работы соберётся штатным, с датами изменения. Сверьте имя в quartz.ts " +
      "с тем, что отдаёт @quartz-community/folder-page.",
  )
}
