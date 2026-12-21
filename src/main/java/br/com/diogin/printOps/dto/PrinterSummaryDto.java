package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.Manufacturer;

public record PrinterSummaryDto(
        Long id,
        String name,
        String ip,
        String mac,
        String serialNumber,
        Manufacturer manufacturer,
        SectorSummaryDto sector,
        Boolean active
) {
}
