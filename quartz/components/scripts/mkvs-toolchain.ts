// В поле file Яндекс Диск возвращает временный адрес для скачивания.
// Получаем его вместе с размером и контрольной суммой одного и того же файла.
export function publicFileUrl(folder: string, name: string) {
  const url = new URL("https://cloud-api.yandex.net/v1/disk/public/resources")
  url.searchParams.set("public_key", folder)
  url.searchParams.set("path", "/" + name)
  url.searchParams.set("fields", "name,type,file,sha256,size,modified")
  return url
}

export function toolchainFile(data: unknown, name: string) {
  if (!data || typeof data !== "object") throw new Error("Нет сведений о файле")
  const file = data as Record<string, unknown>
  if (
    file.type !== "file" ||
    file.name !== name ||
    typeof file.file !== "string" ||
    typeof file.size !== "number" ||
    !Number.isSafeInteger(file.size) ||
    file.size <= 0 ||
    typeof file.sha256 !== "string" ||
    !/^[0-9a-f]{64}$/i.test(file.sha256) ||
    typeof file.modified !== "string" ||
    !Number.isFinite(Date.parse(file.modified))
  ) {
    throw new Error("Не удалось проверить сведения о комплекте")
  }

  const url = new URL(file.file)
  if (
    !["https://downloader.disk.yandex.ru", "https://downloader.disk.yandex.com"].includes(
      url.origin,
    ) ||
    url.username ||
    url.password
  ) {
    throw new Error("Неизвестный адрес загрузки")
  }

  return {
    href: url.href,
    sha256: file.sha256.toLowerCase(),
    size: Math.round(file.size / 1024 ** 2) + " МиБ",
    date: new Date(file.modified).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" }),
  }
}
