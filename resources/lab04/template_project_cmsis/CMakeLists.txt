cmake_minimum_required(VERSION 3.25)
project(lab04 LANGUAGES C ASM)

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

file(GLOB app_sources CONFIGURE_DEPENDS src/app/*.c)
firmware(app_in_ram cm7 "${ram}" ${app_sources})
target_compile_definitions(app_in_ram PRIVATE USER_VECT_TAB_ADDRESS VECT_TAB_SRAM)
firmware(app_in_flash cm7 "${flash}" ${app_sources})
target_link_libraries(app_in_ram PRIVATE app)
target_link_libraries(app_in_flash PRIVATE app)

if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/lib/systim/systim.c")
    set(unity "${kit}/templates/Template_CM7_CM4/Test/Unity")
    firmware(test_systim cm7 "${flash}"
        test/target/test_systim/test_systim.c lib/systim/systim.c
        "${unity}/unity.c" test/target/unity_config.c
    )
    target_compile_definitions(test_systim PRIVATE UNITY_INCLUDE_CONFIG_H)
    target_include_directories(test_systim PRIVATE lib/systim "${unity}" test/target)
    target_link_libraries(test_systim PRIVATE io)
endif()
