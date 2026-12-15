---
title: System-файл
---

**System-файл** (`system.c`) — часть программной поддержки микроконтроллера в [[glossary/cmsis\|CMSIS]], содержащая `SystemInit()`, переменную [[glossary/system-core-clock\|SystemCoreClock]] и функцию `SystemCoreClockUpdate()`.

В системном файле для STM32H745 определена также функция `ExitRun0Mode()`. Например, [[glossary/startup-file\|стартовый код]] может последовательно вызывать `ExitRun0Mode()` и `SystemInit()` до копирования `.data` и обнуления `.bss`. Выбор схемы питания зависит от определения макроса в проекте и должен соответствовать плате.
