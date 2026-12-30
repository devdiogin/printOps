package br.com.diogin.printOps.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FactoryRequestDto(
        @NotBlank(message = "Informe nome da fábrica.")
        @Size(max = 100)
        String name
) {
}
