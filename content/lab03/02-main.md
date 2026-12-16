---
title: "2. Основная часть"
lab: 3
---

## Часть 1. Создание и загрузка программы, которая выполняется из памяти SRAM

1. Скопируйте свой проект [[lab02/index\|ЛР2]] в новую папку без каталога `build`. Запустите VS Code через `start.bat` из [[download/index\|комплекта]] и откройте эту папку. Из [[lab03/index#Файлы к работе\|архива ЛР3]] добавьте `cmake/firmware.cmake` в `cmake` и замените файлы в `.vscode` содержимым папки `vscode`. Пресет `cm7`, файл инструментов и `cmake/lab02.cmake` оставьте. Сверьте `hse_hz` и `supply` с вашим стендом.

2. В `CMakeLists.txt` задайте имя проекта `lab03`. Оставьте настройки ядра `cm7` и определения библиотек `myled` и `vterm` из ЛР2, включая их каталоги заголовков и связь с `cm7`. Уберите обе программы ЛР2, Unity и команды компоновки. В конце файла будет листинг 1. Если у вашей библиотеки светодиодов другое имя, замените `myled` на него.

3. Напишите программу `src/blinker/main.c`, которая мигает жёлтым или зелёным светодиодом. В качестве основы можно взять `hello_led`. В начале `main()` вызовите `__enable_irq()`, если приложение использует прерывания. Загрузчик из части 2 передаёт управление с запрещёнными прерываниями.

4. Скопируйте `stm32h745xx_sram1_CM7.ld` из `sdk/Drivers/CMSIS/Device/ST/STM32H7xx/Source/Templates/gcc/linker` комплекта в `system`. Сравните его с `system/h745cm7_flash.ld`. Компоновщик из комплекта понимает `(READONLY)`. В файле для SRAM найдите области `RAM_EXEC` и `RAM`, адрес таблицы векторов и начальное значение указателя стека.

5. В `system/system.c` найдите запись в `SCB->VTOR`. В этой версии CMSIS макрос `USER_VECT_TAB_ADDRESS` включает перенос таблицы векторов, а `VECT_TAB_SRAM` выбирает [[glossary/axi-sram\|AXI-SRAM]]. Задайте их только для `blinker_ram`. Системный файл компилируется отдельно для каждой программы.

**Листинг 1. Окончание CMakeLists.txt**

<div class="mkvs-retype">

```cmake title="CMakeLists.txt" showLineNumbers
include(cmake/firmware.cmake)
set(system_sources system/startup.s system/system.c
                   system/syscalls.c system/sysmem.c)
set(flash "${CMAKE_CURRENT_SOURCE_DIR}/system/h745cm7_flash.ld")
set(ram "${CMAKE_CURRENT_SOURCE_DIR}/system/stm32h745xx_sram1_CM7.ld")

firmware(blinker_flash cm7 "${flash}" src/blinker/main.c)
firmware(blinker_ram cm7 "${ram}" src/blinker/main.c)
target_compile_definitions(blinker_ram PRIVATE USER_VECT_TAB_ADDRESS VECT_TAB_SRAM)
target_link_libraries(blinker_flash PRIVATE myled vterm)
target_link_libraries(blinker_ram PRIVATE myled vterm)
```

</div>

6. Изучите функцию `firmware`. Найдите знакомые по ЛР2 команды `add_executable`, `target_link_options` и `add_custom_command`. Первые три аргумента задают имя цели, ядро и скрипт компоновщика. Остальные аргументы попадают в `ARGN` и задают исходники программы. В терминале комплекта из корня проекта выполните команды по очереди.

```bat
cmake --preset cm7
cmake --build --preset cm7 --target blinker_flash blinker_ram
arm-none-eabi-objdump -h build/cm7/blinker_flash.elf
arm-none-eabi-objdump -h build/cm7/blinker_ram.elf
```

   Убедитесь, что адрес `.isr_vector` равен `0x08000000` для Flash и `0x24000000` для AXI-SRAM. Загляните в файлы `.map`. Как изменилась область размещения `.text`?

7. Подготовьте стенд как в [[lab02/02-main\|ЛР2]]. Перед записью убедитесь, что разрешено заменить программу CM7. В **Run and Debug** выберите **blinker_ram (CM7, ST-LINK)** и нажмите F5. Отладчик загрузит ELF и установит SP и PC по первым двум словам таблицы векторов. На остановке в `main` проверьте `SCB->VTOR` по адресу `0xE000ED08`. Продолжите выполнение и проверьте мигание. Завершите отладку нажатием Shift+F5.

> [!warning] Два назначения Flash
> Программа `blinker_flash` и загрузчик занимают одно и то же начало Flash. Для сравнения достаточно собрать оба варианта `blinker`. Запись `blinker_flash` заменит загрузчик. При отключении питания содержимое AXI-SRAM теряется.

## Часть 2. Создание программы-загрузчика

Создадим программу `bootloader`, которая выводит меню и обрабатывает различные команды, в том числе команду запуска приложения из памяти AXI-SRAM.

1. Создайте файл `src/bootloader/main.c` с приведённым ниже листингом.

**Листинг 2: src/bootloader/main.c**

```c title="src/bootloader/main.c" showLineNumbers
#include <stm32h7xx.h>
#include <assert.h>
#include <stdio.h>
#include <vterm.h>

#define APP_SRAM_OFFSET 0x24000000
#define NUM_COMMANDS 6
#if NUM_COMMANDS > 9
#error NUM_COMMANDS must be less than 10 or change read_handler_index()
#endif

extern void HardFault_Handler();
volatile uint32_t bootloader_SP = 0;

static const char *gc_help_msg =
    u8"\n\r┌────────────┬──────────────┬────────────┬────────────┬────────────┬────────┐"
    u8"\n\r│ 1:BootSRAM │ 2:UsageFault │ 3:BusFault │ 4:MemFault │ 5:assert() │ 6:User │"
    u8"\n\r└────────────┴──────────────┴────────────┴────────────┴────────────┴────────┘"
    u8"\n\r Выбор [1-6] > ";

static void do_BootSRAM();
static void do_UsageFault();
static void do_MemFault();
static void do_BusFault();
static void do_Assert();
static void do_User();

typedef void (*handler_func_t)();

handler_func_t handlers[NUM_COMMANDS] = {do_BootSRAM, do_UsageFault, do_BusFault,
                                         do_MemFault, do_Assert,     do_User};

uint8_t read_handler_index() {
  while (vterm_keypressed() != 0)
    ;
  char str[2];
  int sz = vterm_gets(str, sizeof(str), 1);
  if (sz < 1)
    return UINT8_MAX;
  return str[0] >= '1' ? str[0] - '1' : UINT8_MAX;
}

void enable_fault_handlers() {
  // Включить генерацию исключений для UsageFault; см. PM0253, п. 4.3.7 на стр. 200
  // SCB->CCR ....
  // Разрешить генерацию исключений; см. PM0253, п. 4.3.9 на
  // стр. 204 SCB->SHCSR ...
}

int main() {
  vterm_init(115200);
  enable_fault_handlers();
  for (;;) {
    printf("\r\n System clock is %ld MHz %s", SystemCoreClock / 1000000, gc_help_msg);
    uint8_t handler_index = read_handler_index();
    if (handler_index < NUM_COMMANDS) {
      handlers[handler_index]();
    }
  }
  return 0;
}

/***************************** Обработчики команд ************************************/

void do_BootSRAM() {

  printf("\nJumping to SRAM app at %08lx....\n", (unsigned long)APP_SRAM_OFFSET);

  // 1) Определить ТВП приложения, адреса начала стека и точки входа приложения
  const uint32_t *app_IV = (uint32_t *)(APP_SRAM_OFFSET);
  uint32_t app_end_stack = (*((uint32_t *)(app_IV)));
  void *app_entry = (void *)(*((uint32_t *)(APP_SRAM_OFFSET + 4)));

  // Доп. 1) Признак того, что был запуск приложения: bootloader_SP != 0
  bootloader_SP = __get_MSP();

  // 2) Отключить все прерывания
  __disable_irq();

  // 3) Задать новый адрес таблицы векторов прерываний
  SCB->VTOR = (uint32_t)app_IV;

  // Доп. 2) Заменяем обработчик HardFault в ТВП на собственный
  NVIC_SetVector(HardFault_IRQn, (uint32_t)HardFault_Handler);

  // Инвалидация кеша инструкций у ядра Cortex-M7
  SCB_InvalidateICache();

  // 4) После смены стека сразу передать управление приложению
  __DSB();
  __ISB();
  __ASM volatile("msr msp, %0\n\tbx %1" :: "r"(app_end_stack), "r"(app_entry) : "memory");
}

void do_UsageFault() {
  // Отслеживаемые ошибки задаются в SCB->UFSR (PM0253.rev5, стр. 209)
  // Например, деление на ноль, обращение к невыровненным данным
}

void do_MemFault() {
  // Нарушение атрибутов памяти,
  // например, попытка выполнения кода из области памяти периферийных устройств
  void *ptr = (void *)0x40000000;
  goto *ptr;
}

void do_BusFault() {
  // Ошибка доступа к памяти по шине
  // Например, попытка чтения из отсутствующей внешней памяти (0x60000000)
}

void do_Assert() { assert(!"Assertion example"); }

void do_User() { puts(u8"\r\nВнезапно выпал снег\n"); }
```

2. Внимательно изучите код программы и попытайтесь предсказать её поведение.

3. Добавьте в конец `CMakeLists.txt` цель для загрузчика.

```cmake
firmware(bootloader cm7 "${flash}" src/bootloader/main.c)
target_link_libraries(bootloader PRIVATE vterm)
```

   Пока обработчик `HardFault_Handler` не определён в отдельном файле, компоновщик использует его слабое определение из `startup.s`.

4. Откройте **Terminal → Run Task…** и выполните **Flash bootloader**. Затем выполните **Load blinker_ram**. Обе задачи сначала собирают выбранную цель. Вторая записывает ELF в AXI-SRAM и сбрасывает МК. После сброса управление получает загрузчик во Flash. Не отключайте питание.

5. Запустите [[glossary/serial-monitor\|Serial Monitor]]. В окне монитора нажмите пробел — на экран будут выведены меню и приглашение ввести команду (рисунок 1).

![Меню загрузчика в окне Serial Monitor](img/fig-01-bootloader-menu.png)

*Рисунок 1 – Меню загрузчика в окне Serial Monitor.*

6. Нажмите клавишу с цифрой 6, чтобы выполнить тестовый пункт меню.

7. После успешной записи приложения нажмите клавишу 1. Убедитесь, что `blinker` мигает. Если питание отключалось, повторите **Load blinker_ram** перед командой 1.

## Часть 3. Реализация обработчиков исключений

1. Создайте файл `src/bootloader/fault_handlers.c` и поместите в него функции обработчиков исключений `MemManageFault` и `HardFault`.

**Листинг 3: src/bootloader/fault_handlers.c**

```c title="src/bootloader/fault_handlers.c" showLineNumbers
#include "stm32h7xx.h"
#include <stdio.h>
#include <vterm.h>

extern volatile uint32_t bootloader_SP;

void MemManage_Handler() {
  puts("\r\nMemory Management Fault exception!");
  uint32_t mmfsr = (SCB->CFSR) & SCB_CFSR_MEMFAULTSR_Msk;
  printf("MMFSR = 0x%02lx\n\r", mmfsr);
  if (mmfsr & 0x01) {
    puts("The processor attempted an instruction fetch from a location that "
         "does not permit execution");
  }
  if (mmfsr & 0x80)
    printf("MMFAR = 0x%lx\n\r", (SCB->MMFAR));
  NVIC_SystemReset();
}

void HardFault_Handler() {
  if (bootloader_SP) {
    __set_MSP(bootloader_SP);
    bootloader_SP = 0;
    vterm_init(115200);
    puts("\r\nApplication HardFault exception\r\n");
  } else {
    puts("\r\nBootloader HardFault exception\r\n");
  }
  NVIC_SystemReset();
}
```

2. Подключите обработчики к загрузчику в конце `CMakeLists.txt` и повторите **Flash bootloader**. Проанализируйте код реализации обработчиков.

```cmake
target_sources(bootloader PRIVATE src/bootloader/fault_handlers.c)
```

   2.1. Имена функций-обработчиков совпадают с именами функций ТВП в [[glossary/startup-file\|startup-файле]].

   2.2. Переопределён обработчик исключения `MemManageFault`. Новый [[glossary/isr\|ISR]] сообщает о своём вызове и о причине возникновения исключения, а в завершение вызывает функцию перезагрузки микроконтроллера.

   2.3. В функции запуска приложения `do_BootSRAM()` вектор исключения `HardFault` заменяется на ISR загрузчика. Поэтому при возникновении этого исключения во время выполнения приложения `blinker` будет вызван обработчик, определённый в файле `fault_handlers.c`.

   2.4. Обработчик исключения `HardFault` использует переменную `bootloader_SP`, чтобы определить, в какой программе возникло исключение. При запуске загрузчика `bootloader_SP` равна нулю, а перед запуском приложения в неё записывается указатель стека загрузчика.

   Если исключение `HardFault` произошло при выполнении кода приложения, обработчик восстановит свой указатель стека и заново инициализирует свои ресурсы — библиотеку `vterm`.

   В завершение обработчик `HardFault` вызывает функцию перезагрузки микроконтроллера.
