package br.com.diogin.printOps.dto;

import java.util.List;

public record FactoryResponseDto(
        Long id,
        String name,
        List<SectorSummaryDto> sectors,
        Boolean active
) {
}
