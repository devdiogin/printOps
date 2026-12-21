package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.Manufacturer;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PrinterRequestDto(
        @NotBlank(message = "Informe o nome da impressora")
        String name,
        @NotBlank(message = "Informe o ip da impressora")
        String ip,
        @NotBlank(message = "Informe o MAC da impressora")
        @Pattern(regexp = "^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$", message = "MAC inválido")
        String mac,
        @NotBlank(message = "Informe o serialNumber da impressora")
        String serialNumber,
        @NotBlank(message = "Informe a comunidade da impressora")
        String snmpCommunity,
        @NotNull(message = "Informe a marca da impressora")
        Manufacturer manufacturer,
        @NotNull(message = "Informe o setor")
        Long sectorId
) {
}
