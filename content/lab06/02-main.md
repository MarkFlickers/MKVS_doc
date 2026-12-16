---
title: "2. Основная часть"
lab: 6
---

## Часть 1. Создание учебного проекта

Два ядра исполняют разные программы. Хоккугенератор на CM4 отправляет строки через UART5. Приложение на CM7 принимает их через USART2 и выводит результат через USART3. У каждой программы своя таблица векторов, свой стек и свои обработчики прерываний.

1. Скопируйте `template_project_HAL_CM7CM4` из [[lab06/index#Файлы к работе\|архива ЛР6]] и откройте копию в VS Code через `start.bat`. Если собираете проект вручную, создайте пустой каталог. Скопируйте в него из шаблона `.vscode`, `cmake`, `CMakePresets.json`, `lib` и `src`. Создайте `include`. В `src/bootloader` находятся [[lab06/07-appendix-bootloader\|загрузчик]] и `dwt.h`. Назначение `lib/nuc745_utils` разобрано в [[lab06/08-appendix-hal-helpers\|приложении 2]].

2. Сравните с ЛР4 файл `cmake/board.cmake`. Функция `stm32_core` задаёт параметры компилятора и компоновщика для конкретного ядра. Вызов для CM7 уже есть в этом файле. Для CM4 понадобится другой набор инструкций и другой блок вычислений с плавающей точкой.

3. Изучите `CMakeLists.txt` или создайте его по листингу 1 при ручной сборке. Сверьте `hse_hz` и `supply` с вашим стендом по ЛР2. Исходные файлы драйверов добавлены к интерфейсной библиотеке `hal`. Поэтому для каждого приложения они компилируются с флагами соответствующего ядра.

**Листинг 1. CMakeLists.txt**

```cmake title="CMakeLists.txt" showLineNumbers
cmake_minimum_required(VERSION 3.25)
project(lab06 LANGUAGES C ASM)

# Сверьте с вашим стендом по ЛР2 до первой записи.
set(hse_hz 8000000)
set(supply USE_PWR_DIRECT_SMPS_SUPPLY)
include(cmake/board.cmake)

add_library(io INTERFACE)
target_sources(io INTERFACE lib/led/led.c lib/vterm/vterm.c)
target_include_directories(io INTERFACE lib/led lib/vterm)

firmware(bootloader cm7 "${flash}" src/bootloader/bootloader.c)
target_link_libraries(bootloader PRIVATE io)

add_library(hal INTERFACE)
target_include_directories(hal INTERFACE include "${drivers}/Inc")
target_compile_definitions(hal INTERFACE USE_HAL_DRIVER USE_FULL_ASSERT)
target_sources(hal INTERFACE "${drivers}/Src/stm32h7xx_hal.c")
foreach(module IN ITEMS cortex dma dma_ex exti flash flash_ex gpio rcc rcc_ex tim tim_ex uart uart_ex usart usart_ex)
    target_sources(hal INTERFACE "${drivers}/Src/stm32h7xx_hal_${module}.c")
endforeach()

add_library(app INTERFACE)
target_link_libraries(app INTERFACE io hal)
target_include_directories(app INTERFACE lib/nuc745_utils)
target_sources(app INTERFACE
    lib/nuc745_utils/boot_guard.c lib/nuc745_utils/error_state.c
    lib/nuc745_utils/gcc_assert.c lib/nuc745_utils/hal_helpers.c
    "${drivers}/Src/stm32h7xx_ll_utils.c"
)

file(GLOB app_sources CONFIGURE_DEPENDS src/cm7app/*.c)
firmware(app_in_ram cm7 "${ram}" ${app_sources})
target_compile_definitions(app_in_ram PRIVATE USER_VECT_TAB_ADDRESS VECT_TAB_SRAM)
firmware(app_in_flash cm7 "${flash}" ${app_sources})
target_link_libraries(app_in_ram PRIVATE app)
target_link_libraries(app_in_flash PRIVATE app)

# Цель появится после добавления исходников хоккугенератора.
file(GLOB cm4_sources CONFIGURE_DEPENDS src/cm4app/*.c)
if(cm4_sources)
    stm32_core(cm4 cortex-m4 fpv4-sp-d16)
    firmware(cm4app_in_flash cm4 "${linker}/stm32h745xx_flash_CM4.ld" ${cm4_sources})
    target_link_libraries(cm4app_in_flash PRIVATE hal io)
endif()
```

4. В терминале комплекта из корня проекта выполните `cmake --preset board`. Пока в `src/cm4app` нет C-файлов, CMake готовит только программы CM7. Вручную создаваемый проект собирайте после настройки заголовков в части 2.

## Часть 2. Конфигурация библиотеки HAL

1. Сопоставьте вызовы `firmware` со скриптами компоновщика из `sdk/Drivers/CMSIS/Device/ST/STM32H7xx/Source/Templates/gcc/linker`.

| Цель | Исходники | Начало таблицы векторов |
| --- | --- | --- |
| `bootloader` | `src/bootloader`, CMSIS | `0x08000000` |
| `app_in_ram` | `src/cm7app`, HAL | `0x24000000` |
| `app_in_flash` | `src/cm7app`, HAL | `0x08000000` |
| `cm4app_in_flash` | `src/cm4app`, HAL | `0x08100000` |

   Запись `app_in_flash` заменяет загрузчик. Для совместной работы с загрузчиком собирайте `app_in_ram`. Настройки отладчика CM7 не записывают прошивку CM4.

2. Заголовок `include/stm32h7xx_hal_conf.h` выбирает модули HAL. В готовом проекте проверьте настройки. При ручной сборке выполните следующие шаги.

   2.1. Найдите в `CMakeLists.txt` определение `USE_HAL_DRIVER` и пути к `include` и `${drivers}/Inc`. Каким целям они передаются?

   2.2. Скопируйте `sdk/Drivers/STM32H7xx_HAL_Driver/Inc/stm32h7xx_hal_conf_template.h` из комплекта в `include` проекта. Переименуйте файл в `stm32h7xx_hal_conf.h`.

   2.3. Откройте `stm32h7xx_hal_conf.h` и закомментируйте в секции **Module Selection** все модули, кроме `HAL_MODULE_ENABLED` и тех, которые понадобятся при решении поставленной задачи:

<div class="mkvs-retype">

```c
#define HAL_MODULE_ENABLED
#define HAL_CORTEX_MODULE_ENABLED
#define HAL_DMA_MODULE_ENABLED
#define HAL_EXTI_MODULE_ENABLED
#define HAL_FLASH_MODULE_ENABLED
#define HAL_GPIO_MODULE_ENABLED
#define HAL_RCC_MODULE_ENABLED
#define HAL_TIM_MODULE_ENABLED
#define HAL_UART_MODULE_ENABLED
#define HAL_USART_MODULE_ENABLED
```

</div>

   2.4. В разделе **Exported macro** файла `stm32h7xx_hal_conf.h` замените весь блок от `#ifdef  USE_FULL_ASSERT` до `#endif /* USE_FULL_ASSERT */` следующей строкой. Оставьте завершающие директивы для C++ и защиты заголовка от повторного включения.

<div class="mkvs-retype">

```c
#include "stm32_assert.h"
```

</div>

3. Создайте файл `include/stm32_assert.h` с содержимым листинга 2. Этот же файл требуется и заголовочным файлам библиотеки LL, поэтому определение макроса `assert_param` выносится в него, а не остаётся в конфигурации HAL.

**Листинг 2: include/stm32_assert.h**

```c title="include/stm32_assert.h" showLineNumbers
#pragma once

#ifdef USE_FULL_ASSERT
#include <assert.h>
#define assert_param(expr) \
    ((expr) ? (void)0U : __assert_func(__FILE__, __LINE__, __ASSERT_FUNC, #expr))
#else
#define assert_param(expr) ((void)0U)
#endif /* USE_FULL_ASSERT */
```

4. Проверьте, что `target_compile_definitions(hal INTERFACE ...)` содержит `USE_FULL_ASSERT`. Без него проверки параметров, встроенные в функции HAL и LL, будут выключены.

   В программе CM7 нарушение проверки приводит к вызову функции `__assert_func()` — она определена в библиотеке `lib/nuc745_utils` и выводит в терминал имя файла, номер строки и текст невыполненного условия, после чего останавливает программу.

5. Выполните `cmake --build --preset board`. В SDK этой версии заголовок Flash нужен также драйверу RCC для настройки задержек доступа к Flash. При ошибке с именем `__HAL_FLASH_GET_LATENCY` проверьте `HAL_FLASH_MODULE_ENABLED`.

## Часть 3. Хоккугенератор

1. Программа-хоккугенератор выполняется на ядре Cortex-M4 микроконтроллера [[glossary/stm32h745\|STM32H745ZI-Q]] и непрерывно передаёт в последовательный асинхронный интерфейс UART5 трёхстрочные хокку в символьном виде, в кодировке UTF-8.

   Формат выдачи одного хокку такой:

   ```text
   #{номер хокку XX}|{строка 1}|{строка 2}|{строка 3}
   ```

   Например:

   ```text
   #06|Тишина кругом.|Проникают в сердце скал|Голоса цикад.
   ```

   Выдача хокку в интерфейс UART выполняется на фиксированной скорости 9600 бод, без проверки чётности и с одним стоповым битом.

2. Хоккугенератору принадлежат следующие ресурсы:

   - ядро Cortex-M4;
   - красный светодиод — индикация работы и ошибки;
   - UART5-TX (вывод PC12);
   - контроллер [[glossary/dma\|DMA2]].

3. Создайте файл `src/cm4app/cm4_main.h` с общими заголовочными файлами и определениями.

**Листинг 3: src/cm4app/cm4_main.h**

```c title="src/cm4app/cm4_main.h" showLineNumbers
#pragma once

#include <stm32h7xx_hal.h>
#include <led.h>

#define SIGNAL_LED led_red

extern UART_HandleTypeDef huart;

void error_handler(void);
```

4. Создайте файл `src/cm4app/cm4_main.c` и поместите в него код листинга 4.

**Листинг 4: src/cm4app/cm4_main.c**

```c title="src/cm4app/cm4_main.c" showLineNumbers
#include "cm4_main.h"

UART_HandleTypeDef huart;

static char hokkus[] =
    u8"#01|Старый пруд.|Прыгнула в воду лягушка.|Всплеск в тишине."
    u8"#02|Хорошо по воде брести|Через тихий летний ручей|С сандалиями в руке."
    u8"#03|О, с какой тоской|Птица из клетки глядит|На полёт мотылька!"
    u8"#04|Вода так холодна!|Уснуть не может чайка,|Качаясь на волне."
    u8"#05|Сочла кукушка|Мгновения летних дней|И улетела."
    u8"#06|Тишина кругом.|Проникают в сердце скал|Голоса цикад."
    u8"#07|Убил паука,|И так одиноко стало|В холоде ночи."
    u8"#08|Чужих меж нами нет!|Мы все друг другу братья|Под вишнями в цвету."
    u8"#09|Отсечь слова.|Ненужное отбросить.|Радостно вздохнуть."
    u8"#10|На полпути.|Не остановится|Цветков паденье!"
    u8"#11|Снег всё сыплет|И сыплет,|Если на него смотреть."
    u8"#12|Зимняя ночь.|Закипает уха|Из озёрной рыбы."
    u8"#13|Лист сакуры…|Такой же формы вырезаю|Из листка бумаги.";

void error_handler(void) {
    while (1) {
        led_on(SIGNAL_LED);
    }
}

static void uart_init(void) {
    huart.Instance = UART5;
    huart.Init.BaudRate = 9600;
    huart.Init.WordLength = UART_WORDLENGTH_8B;
    huart.Init.StopBits = UART_STOPBITS_1;
    huart.Init.Parity = UART_PARITY_NONE;
    huart.Init.HwFlowCtl = UART_HWCONTROL_NONE;
    huart.Init.Mode = UART_MODE_TX;
    huart.Init.OverSampling = UART_OVERSAMPLING_16;
    if (HAL_UART_Init(&huart) != HAL_OK) {  // вызывает HAL_UART_MspInit()
        error_handler();
    }
}

int main(void) {
    HAL_Init();  // вызывает HAL_MspInit()
    uart_init();
    if (HAL_UART_Transmit_DMA(&huart, (uint8_t *)hokkus, (uint16_t)(sizeof(hokkus) - 1)) != HAL_OK) {
        error_handler();
    }
    while (1) {
    }
}

/* ***************************** Коллбек-функции **************************** */

void HAL_UART_TxCpltCallback(UART_HandleTypeDef *uart) {
    (void)uart;
    led_toggle(SIGNAL_LED);  // вызывается из ISR, поэтому здесь нельзя задерживаться
}

void HAL_UART_ErrorCallback(UART_HandleTypeDef *uart) {
    (void)uart;
    error_handler();
}
```

5. Изучите код и алгоритм работы программы.

   5.1. Файл `cm4_main.h` служит для глобальных определений и констант, которые могут использоваться в остальных единицах компиляции программы.

   5.2. В файле `cm4_main.c` в глобальной области видимости определены массив символов `hokkus` с текстом хокку и хендл `huart` типа `UART_HandleTypeDef`.

   5.3. Функция `main()` начинается с вызова `HAL_Init()`. Эта функция должна быть вызвана раньше любой другой функции библиотеки HAL и выполняет инициализацию библиотеки: настраивает системный таймер [[glossary/systick\|SysTick]] и задаёт политику [[glossary/priority-grouping\|группировки приоритетов]] контроллера прерываний (16 вытесняемых приоритетов). В завершение `HAL_Init()` вызывает коллбек-функцию `HAL_MspInit()`, которую разработчик может переопределить для глобальной инициализации ресурсов микроконтроллера.

   5.4. Следующий шаг после инициализации библиотеки — вызов функции инициализации устройства `uart_init()`.

   Конфигурация устройства UART выполняется заполнением полей структуры `Init` дескриптора `huart`. После установки нужных значений дескриптор передаётся в функцию `HAL_UART_Init()`, которая, в свою очередь, вызывает коллбек-функцию `HAL_UART_MspInit()`. Для успешной инициализации UART эту функцию необходимо переопределить, выполнив в ней настройку тактирования UART, портов ввода-вывода и других требуемых ресурсов.

   5.5. Затем в `main()` вызывается функция `HAL_UART_Transmit_DMA()` — она передаёт массив с хокку в UART в режиме [[glossary/dma\|DMA]]. Поток DMA настроен на циклический режим, поэтому по завершении передачи массива контроллер DMA автоматически перезагрузит собственные счётчик размера данных и адреса источника и приёмника и начнёт новый цикл передачи.

   5.6. Вызов `HAL_UART_Transmit_DMA()` неблокирующий: передача выполняется в фоновом режиме. Поэтому `main()` завершается пустым [[glossary/superloop\|суперциклом]].

   5.7. Ошибки передачи и факт завершения цикла передачи отслеживаются специально предусмотренными коллбек-функциями `HAL_UART_ErrorCallback()` и `HAL_UART_TxCpltCallback()`. Здесь они переопределены для сигнализации светодиодом: при возникновении ошибки красный светодиод остаётся постоянно включённым, а в рабочем режиме переключается после каждого завершённого цикла передачи. Обе функции вызываются из [[glossary/isr\|обработчика прерывания]], поэтому выполнять в них длительные операции — в том числе задержки — нельзя.

6. Приложение HAL должно содержать msp-файл с определением функций обратного вызова для низкоуровневой инициализации ресурсов. Создайте файл `src/cm4app/cm4_msp.c` с кодом листинга 5.

**Листинг 5: src/cm4app/cm4_msp.c**

```c title="src/cm4app/cm4_msp.c" showLineNumbers
#include "cm4_main.h"

void HAL_MspInit(void) {
    led_enable(SIGNAL_LED);
}

void HAL_UART_MspInit(UART_HandleTypeDef *uart) {
    if (uart->Instance == UART5) {
        // UART5 (передатчик): PC12 (AF8) -> UART5_TX, PD2 (AF8) -> UART5_RX

        // Конфигурация тактирования
        __HAL_RCC_UART5_CLK_ENABLE();
        __HAL_RCC_GPIOC_CLK_ENABLE();
        __HAL_RCC_DMA2_CLK_ENABLE();
        __HAL_RCC_USART234578_CONFIG(RCC_USART234578CLKSOURCE_HSI);  // источник kernel clock

        // Конфигурация вывода TX
        GPIO_InitTypeDef gpio_init = {.Pin = GPIO_PIN_12,
                                      .Mode = GPIO_MODE_AF_PP,
                                      .Pull = GPIO_PULLUP,
                                      .Speed = GPIO_SPEED_FREQ_LOW,
                                      .Alternate = GPIO_AF8_UART5};
        HAL_GPIO_Init(GPIOC, &gpio_init);

        // Конфигурация потока DMA2 на передачу
        static DMA_HandleTypeDef hdma_tx = {0};
        hdma_tx.Instance = DMA2_Stream0;
        hdma_tx.Init.Request = DMA_REQUEST_UART5_TX;
        hdma_tx.Init.Direction = DMA_MEMORY_TO_PERIPH;
        hdma_tx.Init.PeriphInc = DMA_PINC_DISABLE;
        hdma_tx.Init.MemInc = DMA_MINC_ENABLE;
        hdma_tx.Init.PeriphDataAlignment = DMA_PDATAALIGN_BYTE;
        hdma_tx.Init.MemDataAlignment = DMA_MDATAALIGN_BYTE;
        hdma_tx.Init.Mode = DMA_CIRCULAR;
        hdma_tx.Init.Priority = DMA_PRIORITY_LOW;
        hdma_tx.Init.FIFOMode = DMA_FIFOMODE_DISABLE;

        if (HAL_DMA_Init(&hdma_tx) != HAL_OK) {
            error_handler();
        }
        __HAL_LINKDMA(uart, hdmatx, hdma_tx);

        // Приоритеты и разрешение прерываний
        HAL_NVIC_SetPriority(DMA2_Stream0_IRQn, 1, 0);
        HAL_NVIC_EnableIRQ(DMA2_Stream0_IRQn);
        HAL_NVIC_SetPriority(UART5_IRQn, 1, 0);
        HAL_NVIC_EnableIRQ(UART5_IRQn);
    }
}
```

7. Изучите код файла `cm4_msp.c`.

   7.1. В функции `HAL_MspInit()` выполняется инициализация используемых светодиодов.

   7.2. В функции `HAL_UART_MspInit()` выполняется низкоуровневая инициализация UART5 для передачи данных в режиме DMA.

   Включается тактирование всех задействованных периферийных блоков: [[glossary/gpio\|GPIO]], DMA2 и самого UART. Для этого в библиотеке HAL предусмотрены макросы вида `__HAL_RCC_PPP_CLK_ENABLE()`, где PPP — название устройства.

   Ряд устройств, в том числе UART, тактируются от двух источников: сигнал шины тактирует регистры устройства, а отдельный сигнал kernel clock — его функциональную часть, от которой и зависит скорость обмена. Для выбора источника kernel clock в библиотеке HAL предусмотрены макросы вида `__HAL_RCC_PPP_CONFIG()`.

   7.3. Выводы, используемые под UART, должны быть переведены в режим альтернативной функции с соответствующим номером. Номера альтернативных функций для портов ввода-вывода приведены в таблицах 9–19 [даташита микроконтроллера](docs/ds12923-stm32h745zi.pdf#page=87).

   7.4. При использовании DMA необходимо создать и инициализировать дескриптор потока DMA и связать его с дескриптором UART специальным макросом `__HAL_LINKDMA()`. Обратите внимание, что дескриптор потока объявлен как `static`: драйвер сохраняет указатель на него и обращается к нему всё время работы программы, поэтому локальная автоматическая переменная здесь не годится.

   7.5. При работе с UART в режиме DMA задаются приоритеты и разрешаются прерывания и соответствующего потока DMA, и самого приёмопередатчика UART.

8. Согласно UM2217 обработчики прерываний должны быть определены в отдельном файле. Создайте файл `src/cm4app/cm4_it.c` и поместите в него код листинга 6.

**Листинг 6: src/cm4app/cm4_it.c**

```c title="src/cm4app/cm4_it.c" showLineNumbers
#include "cm4_main.h"

void SysTick_Handler(void) { HAL_IncTick(); }

void DMA2_Stream0_IRQHandler(void) { HAL_DMA_IRQHandler(huart.hdmatx); }

void UART5_IRQHandler(void) { HAL_UART_IRQHandler(&huart); }

void HardFault_Handler(void) { error_handler(); }
```

9. Изучите код листинга 6.

   9.1. В обработчике прерываний системного таймера `SysTick_Handler()` вызывается функция `HAL_IncTick()`. Настройка системного таймера на генерацию прерываний с периодом 1 мс выполняется в `HAL_Init()`. Вызов `HAL_IncTick()` необходим для работы функции `HAL_Delay()` и многих других функций библиотеки, использующих таймер.

   9.2. Все остальные обработчики прерываний в HAL-приложении должны вызывать соответствующие функции драйвера — они называются `HAL_PPP_IRQHandler()`, где PPP — имя устройства (драйвера).

   9.3. Имя обработчика должно в точности совпадать с именем в [[glossary/isr-vector\|таблице векторов прерываний]] из startup-файла. Для пятого приёмопередатчика это `UART5_IRQHandler()`, а не `USART5_IRQHandler()`: при опечатке компоновщик молча оставит в таблице заглушку `Default_Handler`, и обработчик просто не получит управления.

10. Настройте проект заново и проверьте два образа во Flash.

```bat
cmake --preset board
cmake --build --preset board --target cm4app_in_flash bootloader
arm-none-eabi-objdump -h build/board/cm4app_in_flash.elf
arm-none-eabi-objdump -h build/board/bootloader.elf
```

   10.1. Сравните адреса `.isr_vector` с таблицей из части 2. Записью программы CM4 вы замените прежнюю прошивку второго ядра, в том числе `cm4_park` из ЛР2, если она была записана.

> [!warning] Режим старта второго ядра
> Для опыта с командой **Run CM4** нужен стенд, где после сброса запускается CM7, а запуск CM4 отложен до команды первого ядра. Уточните режим у преподавателя до записи. Если оба ядра стартуют сразу, хоккугенератор начнёт работать самостоятельно. Программа ожидания `cm4_park` действует только до замены образа CM4. Выбор system-файла не меняет режим старта. Задачи проекта не меняют Option Bytes.

   10.2. Убедитесь, что на стенде разрешена замена обеих прошивок. Выполните из **Terminal → Run Task…** задачу **Flash cm4app_in_flash**, затем **Flash bootloader**. Откройте [[glossary/serial-monitor\|Serial Monitor]] на 115200 бит/с. В меню введите **2 (Run CM4)**. Наблюдайте переключение красного светодиода после каждого цикла передачи.

   10.3. При выполнении заданий вносите изменения в `src/cm7app`. Для запуска через загрузчик используйте **Load app_in_ram**. После записи МК сбрасывается, а запуск CM4 выполняет уже ваша программа.

## Часть 4. Хоккуанализатор

1. Второе устройство — хоккуанализатор — принимает и обрабатывает данные хоккугенератора. Программа хоккуанализатора выполняется на ядре Cortex-M7 и принимает хокку по интерфейсу USART2 в описанном выше формате.

2. Связь и разделение ресурсов между программами.

   2.1. Для сопряжения устройств по интерфейсу UART понадобится всего одна линия — перемычка, соединяющая UART5-TX (вывод PC12) и USART2-RX (вывод PD6). Схема соединения показана на рисунке 3.

![Перемычка между контактом 10 разъёма CN8 и контактом 4 разъёма CN9 отладочной платы](img/fig-03-uart-jumper.png)

*Рисунок 3 – Соединение UART5-TX (вывод PC12) и USART2-RX (вывод PD6) на отладочной плате ST Nucleo H745ZI-Q.*

   2.2. Если перемычки на отладочной плате нет, установите её, предварительно отключив плату от компьютера.

3. Хоккуанализатору принадлежат следующие ресурсы:

   - ядро Cortex-M7;
   - [[glossary/usart\|USART3]] — вывод через [[glossary/st-link\|ST-Link]] для печати хокку, сообщений об ошибках и взаимодействия с пользователем через терминал;
   - жёлтый и зелёный светодиоды — индикация;
   - USART2-RX (вывод PD6) и прочие ресурсы.

4. Программу хоккуанализатора предстоит написать самостоятельно — в [[lab06/03-task-1\|практических заданиях]].
