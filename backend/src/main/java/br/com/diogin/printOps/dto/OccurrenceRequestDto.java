package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.OccurrenceType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OccurrenceRequestDto(
        @NotNull(message = "Informe a impressora.")
        Long printerId,
        @NotNull(message = "Informe o tipo de ocorrencia.")
        OccurrenceType occurrenceType,
        @Size(max = 250, message = "Máximo 250 caracteres.")
        String observation
) {
}
