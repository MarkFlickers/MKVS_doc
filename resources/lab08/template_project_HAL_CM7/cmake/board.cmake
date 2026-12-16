include(cmake/firmware.cmake)
set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

if(NOT DEFINED ENV{MKVS_TOOLCHAIN_ROOT})
    message(FATAL_ERROR "Open the project via start.bat or shell.bat in MKVS Toolchain Portable")
endif()
file(TO_CMAKE_PATH "$ENV{MKVS_TOOLCHAIN_ROOT}" kit)
set(cmsis "${kit}/sdk/Drivers/CMSIS")
set(drivers "${kit}/sdk/Drivers/STM32H7xx_HAL_Driver")
set(device "${cmsis}/Device/ST/STM32H7xx")
set(templates "${device}/Source/Templates")
set(runtime "${kit}/templates/Template_CM7_CM4/CM7/Core/Src")
set(system_sources
    "${templates}/gcc/startup_stm32h745xx.s"
    "${templates}/system_stm32h7xx_dualcore_boot_cm4_cm7.c"
    "${runtime}/syscalls.c" "${runtime}/sysmem.c"
)
set(linker "${templates}/gcc/linker")
set(flash "${linker}/stm32h745xx_flash_CM7.ld")
set(ram "${linker}/stm32h745xx_sram1_CM7.ld")

function(stm32_core core cpu fpu)
    string(TOUPPER "${core}" id)
    set(flags -mcpu=${cpu} -mthumb -mfpu=${fpu} -mfloat-abi=hard)
    add_library(${core} INTERFACE)
    target_compile_options(${core} INTERFACE ${flags} -Wall -Wextra)
    target_link_options(${core} INTERFACE ${flags})
    target_compile_definitions(${core} INTERFACE
        STM32H745xx CORE_${id} HSE_VALUE=${hse_hz}U ${supply}
    )
    target_include_directories(${core} INTERFACE "${cmsis}/Include" "${device}/Include")
endfunction()

stm32_core(cm7 cortex-m7 fpv5-d16)
