package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.OccurrenceRequestDto;
import br.com.diogin.printOps.dto.OccurrenceResponseDto;
import br.com.diogin.printOps.entity.OccurrenceEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = {PrinterMapper.class})
public interface OccurrenceMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "printer", ignore = true)
    @Mapping(target = "occurrenceStatus", ignore = true)
    @Mapping(target = "observation", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    OccurrenceEntity toEntity(OccurrenceRequestDto dto);

    @Mapping(source = "printer.name", target = "printerName")
    OccurrenceResponseDto toResponse(OccurrenceEntity occurrence);

    @Mapping(source = "printer.name", target = "printerName")
    List<OccurrenceResponseDto> toResponseList(List<OccurrenceEntity> occurrence);
}
