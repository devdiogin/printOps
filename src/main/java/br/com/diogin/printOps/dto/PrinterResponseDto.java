package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.Manufacturer;

import java.util.List;

public record PrinterResponseDto(
        Long id,
        String name,
        String ip,
        String mac,
        String serialNumber,
        Manufacturer manufacturer,
        SectorResponseDto sector,
        List<CountingResponseDto> countings,
        String sectorName,
        Boolean active
) {
}
