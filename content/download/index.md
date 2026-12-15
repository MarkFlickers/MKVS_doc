---
title: Скачать MKVS Toolchain Portable
---

Комплект для [[lab01/index\|ЛР1]] и [[lab02/index\|ЛР2]] включает VS Code с расширениями, CMake, Ninja, компиляторы GCC для ПК и микроконтроллера, отладчики и библиотеки. После распаковки можно работать без интернета.

<div class="mkvs-toolchain">
  <strong class="mkvs-filename">MKVS_Toolchain.exe</strong>
  <div class="mkvs-file-info">Windows 10 и 11 (x64) · <span class="mkvs-size">636 МиБ</span> · Обновлён&nbsp;<span class="mkvs-date">15.12.2026</span></div>
  <div class="mkvs-file-actions">
    <button class="mkvs-download" type="button" hidden>Скачать комплект</button>
    <a href="https://disk.yandex.ru/d/l4JYyD6TxKpi_Q" target="_blank" rel="noopener noreferrer" data-router-ignore data-no-popover="true">Открыть папку на Яндекс Диске</a>
  </div>
  <div role="status" aria-live="polite"></div>
  <div class="mkvs-checksum">SHA-256 <code>bd3a0bc7b60562d2adff886c103cee55e6058ea099703b373ee1a2eea9e9d086</code></div>
</div>

Это самораспаковывающийся архив без STM32CubeMX. Для распакованных файлов понадобится около 3,6 ГиБ. Если загрузка не началась, откройте папку на Яндекс Диске и скачайте `MKVS_Toolchain.exe`.

## Как проверить файл

Откройте PowerShell в папке со скачанным файлом и выполните команду.

```powershell
(Get-FileHash .\MKVS_Toolchain.exe -Algorithm SHA256).Hash
```

Сравните полученную строку с контрольной суммой SHA-256 под кнопкой скачивания. Регистр букв не важен. Если суммы различаются, не запускайте файл. Скачайте его ещё раз. При повторном несовпадении обратитесь к преподавателю.

## Распаковка и запуск

1. Запустите `MKVS_Toolchain.exe`. В поле пути укажите `C:\MKVS_Toolchain` и нажмите **Extract**. Если на диске C нет прав на запись, выберите другую папку с коротким путём без кириллицы, пробелов и символа `&`.
2. Откройте выбранную папку. Запустите `start.bat`, чтобы открыть портативный VS Code. Для создания ярлыка на рабочем столе можно выполнить `create-shortcut.bat`.
3. Перейдите к [[lab01/index\|ЛР1]]. Скачайте архив с файлами работы и распакуйте его отдельно от проекта. Для [[lab02/index\|ЛР2]] используйте тот же комплект инструментов.
