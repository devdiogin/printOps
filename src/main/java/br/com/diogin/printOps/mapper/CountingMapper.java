package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.PrinterRequestDto;
import br.com.diogin.printOps.entity.CountingEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {PrinterMapper.class})
public interface CountingMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "printer", ignore = true)
    @Mapping(target = "referenceDate", ignore = true)
    CountingEntity toEntity(PrinterRequestDto dto);
}
