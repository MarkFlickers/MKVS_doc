---
title: "Лабораторная работа 08. Основы встраиваемых операционных систем реального времени на примере FreeRTOS"
---

## Введение

В предыдущих работах многозадачность решалась простым способом — [[glossary/cooperative-scheduler\|кооперативным планировщиком]] на [[glossary/software-timer\|программных таймерах]]. Он не требует ничего, кроме [[glossary/systick\|системного таймера]], но держится на дисциплине самих задач: каждая обязана быстро вернуть управление, иначе встанет вся программа.

Более универсальный инструмент — [[glossary/rtos\|операционная система реального времени]] с [[glossary/preemptive-scheduler\|вытесняющим планировщиком]]. Она отбирает процессор у задачи сама, поэтому долгая задача больше не блокирует остальные, а время отклика системы можно оценить заранее.

В настоящей работе рассматривается [[glossary/freertos\|FreeRTOS]] — одна из самых популярных ОСРВ для микроконтроллеров: открытый исходный код, малое потребление ресурсов и полный набор классических средств синхронизации. Программа работы строится вокруг демонстрационного примера с движущимся по экрану квадратом: сначала он рисуется двумя независимыми задачами, затем к ним добавляются [[glossary/mutex\|мьютекс]], [[glossary/semaphore\|семафор]] и [[glossary/message-queue\|очередь сообщений]].

## Цели работы

- изучить архитектуру и основные концепции встраиваемых ОСРВ на примере [[glossary/freertos\|FreeRTOS]];
- освоить механизмы синхронизации: [[glossary/message-queue\|очереди]], [[glossary/semaphore\|семафоры]], [[glossary/mutex\|мьютексы]];
- научиться применять ОСРВ при разработке программных решений.

## Подготовка и защита лабораторной работы

> [!todo] Выполнить во время подготовки к лабораторной работе
> 1. Для подготовки к выполнению и защите лабораторной работы необходимо:
>    1) Изучить настоящее пособие и выполнить практические задания.
>    2) Подготовить конспект и черновые проекты решения практических задач.
>    3) Ознакомиться с рекомендуемой литературой [1] и [2].
>    4) Проверить свои знания по перечню вопросов для самопроверки.

2. Защита лабораторной работы

   На защиту выносится демонстрационный проект, собранный по разделу [[lab08/02-main\|«Основная часть»]], а также программа, написанная по практическому заданию. Созданные программные решения должны компилироваться и запускаться без ошибок и предупреждений.

   Во время защиты необходимо:

   ![[_shared/defence#^defence-checklist]]

## Файлы к работе

[Скачать файлы работы](lab08/resources/mkvs-26-lr8-resources.zip)

В архиве три папки. В `template_project_HAL_CM7` находится тот же проект для Cortex-M7 с библиотекой HAL, что и в [[lab07/index\|ЛР7]]. В `FreeRTOS` лежат ядро V10.6.2, порт для GCC и Cortex-M7, схема выделения памяти `heap_4` и файл конфигурации. В `display` находится драйвер дисплея [[glossary/ili9488\|ILI9488]] с функциями рисования через [[glossary/spi\|SPI]].

Для работы без сети заранее сохраните архив, [[download/index\|MKVS Toolchain Portable]] и нужные [[docs/index\|документы]]. Комплект из ЛР2 подойдёт и для этой работы.

## Литература и внешние ресурсы

> [!info] Изучить документы во время подготовки к лабораторной работе
> 1. [Mastering the FreeRTOS Real Time Kernel](docs/mastering-the-freertos-kernel.pdf) — учебное руководство по ядру FreeRTOS: разделы [2 Heap Memory Management](docs/mastering-the-freertos-kernel.pdf#page=51), [3 Task Management](docs/mastering-the-freertos-kernel.pdf#page=70), [4 Queue Management](docs/mastering-the-freertos-kernel.pdf#page=128), [6 Interrupt Management](docs/mastering-the-freertos-kernel.pdf#page=208) и [7 Resource Management](docs/mastering-the-freertos-kernel.pdf#page=260).
> 2. [The FreeRTOS Reference Manual](docs/freertos-reference-manual-v10.pdf) — справочник по функциям API: [2 Task and Scheduler API](docs/freertos-reference-manual-v10.pdf#page=22), [3 Queue API](docs/freertos-reference-manual-v10.pdf#page=157), [4 Semaphore API](docs/freertos-reference-manual-v10.pdf#page=208) и [7 Kernel Configuration](docs/freertos-reference-manual-v10.pdf#page=323).
> 3. [MSP3520](docs/msp3520-display-user-manual.pdf) — руководство на дисплейный модуль лабораторного стенда.
> 4. [FreeRTOS.org](https://www.freertos.org/) — сайт проекта: исходные коды, документация и примеры.
