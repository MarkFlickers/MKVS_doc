# Arm GNU Toolchain for the STM32H745 (Cortex-M7 and Cortex-M4).
#
# The compiler comes from ARM_GCC_ROOT, which start.bat and shell.bat of the
# bundle set. Without that variable arm-none-eabi-gcc must be on PATH.
#
# The core flags are not set here. One build makes images for both cores, so the
# flags belong to each target: see cmake/board.cmake.
#
# Common flags go into the *_INIT variables. CMake reads this file more than
# once per configure, and appending to CMAKE_C_FLAGS here would repeat them.

set(CMAKE_SYSTEM_NAME               Generic)
set(CMAKE_SYSTEM_PROCESSOR          arm)

if(CMAKE_HOST_WIN32)
    set(TOOLCHAIN_SUFFIX            ".exe")
else()
    set(TOOLCHAIN_SUFFIX            "")
endif()

if(DEFINED ENV{ARM_GCC_ROOT})
    file(TO_CMAKE_PATH "$ENV{ARM_GCC_ROOT}" TOOLCHAIN_ROOT)
    set(TOOLCHAIN_BIN_DIR           ${TOOLCHAIN_ROOT}/bin/)
else()
    set(TOOLCHAIN_BIN_DIR           "")
endif()

set(TOOLCHAIN_PREFIX                ${TOOLCHAIN_BIN_DIR}arm-none-eabi-)

set(CMAKE_C_COMPILER                ${TOOLCHAIN_PREFIX}gcc${TOOLCHAIN_SUFFIX})
set(CMAKE_ASM_COMPILER              ${CMAKE_C_COMPILER})
set(CMAKE_OBJCOPY                   ${TOOLCHAIN_PREFIX}objcopy${TOOLCHAIN_SUFFIX} CACHE FILEPATH "")
set(CMAKE_SIZE                      ${TOOLCHAIN_PREFIX}size${TOOLCHAIN_SUFFIX} CACHE FILEPATH "")

set(CMAKE_EXECUTABLE_SUFFIX_ASM     ".elf")
set(CMAKE_EXECUTABLE_SUFFIX_C       ".elf")

set(CMAKE_TRY_COMPILE_TARGET_TYPE   STATIC_LIBRARY)

set(CMAKE_C_FLAGS_INIT              "-fdata-sections -ffunction-sections -fno-common -fstack-usage")
set(CMAKE_ASM_FLAGS_INIT            "-x assembler-with-cpp -MMD -MP")

# Per-config flags are set directly: their *_INIT gets the CMake defaults
# (-O3, -DNDEBUG) appended.
set(CMAKE_C_FLAGS_DEBUG             "-Og -g3")
set(CMAKE_C_FLAGS_RELEASE           "-O2 -g")
set(CMAKE_ASM_FLAGS_DEBUG           "-g3")
set(CMAKE_ASM_FLAGS_RELEASE         "-g")

set(CMAKE_EXE_LINKER_FLAGS_INIT     "--specs=nano.specs -Wl,--gc-sections -Wl,--print-memory-usage")
