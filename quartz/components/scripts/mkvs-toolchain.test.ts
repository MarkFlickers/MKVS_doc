import test from "node:test"
import assert from "node:assert/strict"
import { publicFileUrl, toolchainFile } from "./mkvs-toolchain"

const name = "MKVS_Toolchain.exe"
const data = {
  type: "file",
  name,
  file: "https://downloader.disk.yandex.ru/disk/example?filename=MKVS_Toolchain.exe",
  size: 666898015,
  modified: "2026-12-14T22:15:00Z",
  sha256: "ab".repeat(32),
}

test("запрашивается сам файл в публичной папке, включая пробелы и знак плюс", () => {
  const folder = "https://disk.yandex.ru/d/example"
  const url = publicFileUrl(folder, "МКВС + SDK.exe")
  assert.equal(url.origin, "https://cloud-api.yandex.net")
  assert.equal(url.pathname, "/v1/disk/public/resources")
  assert.equal(url.searchParams.get("public_key"), folder)
  assert.equal(url.searchParams.get("path"), "/МКВС + SDK.exe")
  for (const key of Object.keys(data)) {
    assert.ok(url.searchParams.get("fields")?.split(",").includes(key))
  }
})

test("размер в МиБ и дата по Москве относятся к скачиваемому файлу", () => {
  assert.deepEqual(toolchainFile(data, name), {
    href: data.file,
    size: "636 МиБ",
    date: "15.12.2026",
    sha256: data.sha256,
  })
})

test("при неверных метаданных или постороннем адресе скачивание не начинается", () => {
  for (const patch of [
    { type: "dir" },
    { name: "other.exe" },
    { sha256: "not-a-hash" },
    { size: 0 },
    { modified: "unknown" },
    { file: undefined },
    { file: "http://downloader.disk.yandex.ru/disk/example" },
    { file: "https://downloader.disk.yandex.ru.example.org/disk/example" },
    { file: "https://example.org@downloader.disk.yandex.ru/disk/example" },
    { file: "javascript:alert(1)" },
  ]) {
    assert.throws(() => toolchainFile({ ...data, ...patch }, name))
  }
})
