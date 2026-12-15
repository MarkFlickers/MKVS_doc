set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

if(NOT hse_hz OR NOT supply)
    message(FATAL_ERROR "Complete steps 3.1 and 3.2 in part 2")
endif()
