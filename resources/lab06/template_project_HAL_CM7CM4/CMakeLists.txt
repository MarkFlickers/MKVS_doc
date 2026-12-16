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
