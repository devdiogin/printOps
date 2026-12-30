package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.CountingResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {PrinterMapper.class})
public interface CountingMapper {

    @Mapping(source = "printer.name", target = "printerName")
    CountingResponseDto toResponse(CountingEntity dto);
}
