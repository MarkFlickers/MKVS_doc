# Для каждой программы нужны свои системные объекты и таблица векторов.
function(firmware name core script)
    add_executable(${name} ${ARGN} ${system_sources})
    target_link_libraries(${name} PRIVATE ${core})
    target_link_options(${name} PRIVATE
        "-T${script}" --specs=nosys.specs "-Wl,-Map=${name}.map"
    )
    set_target_properties(${name} PROPERTIES
        LINK_DEPENDS "${script}"
        ADDITIONAL_CLEAN_FILES "${name}.map;${name}.hex;${name}.bin"
    )
    add_custom_command(TARGET ${name} POST_BUILD
        COMMAND ${CMAKE_SIZE} $<TARGET_FILE:${name}>
        COMMAND ${CMAKE_OBJCOPY} -O binary $<TARGET_FILE:${name}> ${name}.bin
        COMMAND ${CMAKE_OBJCOPY} -O ihex $<TARGET_FILE:${name}> ${name}.hex
        VERBATIM
    )
endfunction()
