import { publicFileUrl, toolchainFile } from "./scripts/mkvs-toolchain"

function installToolchain() {
  const box = document.querySelector("article .mkvs-toolchain")
  const button = box?.querySelector("button")
  const folder = box?.querySelector("a")?.href
  const name = box?.querySelector(".mkvs-filename")?.textContent?.trim()
  const status = box?.querySelector('[role="status"]')
  const size = box?.querySelector(".mkvs-size")
  const date = box?.querySelector(".mkvs-date")
  const hash = box?.querySelector(".mkvs-checksum code")
  if (!button || !folder || !name || !status || !size || !date || !hash) return

  const label = button.textContent
  const page = new AbortController()
  button.hidden = false
  button.addEventListener(
    "click",
    async () => {
      button.disabled = true
      button.textContent = "Получаем ссылку…"
      status.textContent = ""
      const request = new AbortController()
      const cancel = () => request.abort()
      const timer = window.setTimeout(cancel, 12000)
      page.signal.addEventListener("abort", cancel)
      try {
        const response = await fetch(publicFileUrl(folder, name), {
          cache: "no-store",
          credentials: "omit",
          signal: request.signal,
        })
        if (!response.ok) throw new Error("Файл недоступен")
        const file = toolchainFile(await response.json(), name)
        if (page.signal.aborted) return
        size.textContent = file.size
        date.textContent = file.date
        hash.textContent = file.sha256
        // Яндекс Диск отвечает 403 при переходе с Referer стороннего сайта.
        // Файл сохраняет сам браузер по Content-Disposition.
        const download = document.createElement("a")
        download.href = file.href
        download.rel = "noreferrer"
        download.click()
      } catch {
        if (!page.signal.aborted) {
          status.textContent = "Не удалось получить ссылку. Откройте папку на Яндекс Диске."
        }
      } finally {
        window.clearTimeout(timer)
        page.signal.removeEventListener("abort", cancel)
        button.textContent = label
        button.disabled = false
      }
    },
    { signal: page.signal },
  )
  window.addCleanup(() => page.abort())
}

document.addEventListener("nav", installToolchain)

export default ""
