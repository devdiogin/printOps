package br.com.diogin.printOps.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SectorRequestDto(
        @NotBlank(message = "Informe o nome do setor")
        @Size(max = 100)
        String name,
        @NotNull(message = "Informe a fábrica")
        Long factoryId
) {
}
