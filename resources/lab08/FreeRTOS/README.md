# FreeRTOS для ЛР8

FreeRTOS Kernel V10.6.2 из STM32CubeH7 1.13.0, каталог
`Middlewares/Third_Party/FreeRTOS/Source`. Условия распространения приведены
в файле LICENSE и в заголовках исходников.

Оставлены ядро, заголовки, порт GCC для Cortex-M7 r0p1 и менеджер кучи
heap_4. В include/FreeRTOSConfig.h из шаблона ST убраны настройки обёртки
CMSIS-RTOS V2, указан заголовок STM32H7 и назначен SysTick для FreeRTOS.
Базовое время HAL в этой работе отсчитывает TIM2. До сборки выполните
настройку из первой части ЛР8.
