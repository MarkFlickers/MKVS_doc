cmake_minimum_required(VERSION 3.25)
project(lab05 LANGUAGES C ASM)

# Сверьте с вашим стендом по ЛР2 до первой записи.
set(hse_hz 8000000)
set(supply USE_PWR_DIRECT_SMPS_SUPPLY)
include(cmake/board.cmake)

add_library(io INTERFACE)
target_sources(io INTERFACE lib/led/led.c lib/vterm/vterm.c)
target_include_directories(io INTERFACE lib/led lib/vterm)

firmware(bootloader cm7 "${flash}" src/bootloader/bootloader.c)
target_link_libraries(bootloader PRIVATE io)

add_library(app INTERFACE)
target_link_libraries(app INTERFACE io)
target_compile_definitions(app INTERFACE USE_FULL_LL_DRIVER USE_FULL_ASSERT)
target_include_directories(app INTERFACE lib/LL "${drivers}/Inc" lib/nuc745_utils)
target_sources(app INTERFACE
    lib/nuc745_utils/boot_guard.c
    "${drivers}/Src/stm32h7xx_ll_gpio.c"
    "${drivers}/Src/stm32h7xx_ll_exti.c"
    "${drivers}/Src/stm32h7xx_ll_rcc.c"
    "${drivers}/Src/stm32h7xx_ll_utils.c"
)

file(GLOB app_sources CONFIGURE_DEPENDS src/app/*.c)
firmware(app_in_ram cm7 "${ram}" ${app_sources})
target_compile_definitions(app_in_ram PRIVATE USER_VECT_TAB_ADDRESS VECT_TAB_SRAM)
firmware(app_in_flash cm7 "${flash}" ${app_sources})
target_link_libraries(app_in_ram PRIVATE app)
target_link_libraries(app_in_flash PRIVATE app)
