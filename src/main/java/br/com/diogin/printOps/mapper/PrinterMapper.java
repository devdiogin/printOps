package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.PrinterRequestDto;
import br.com.diogin.printOps.dto.PrinterResponseDto;
import br.com.diogin.printOps.entity.PrinterEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring", uses = {SectorMapper.class, CountingMapper.class})
public interface PrinterMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "sector", ignore = true)
    @Mapping(target = "countings", ignore = true)
    @Mapping(target = "active", ignore = true)
    PrinterEntity toEntity(PrinterRequestDto dto);

    @Mapping(source = "sector.name", target = "sectorName")
    PrinterResponseDto toResponse(PrinterEntity dto);

    List<PrinterResponseDto> toResponseList(List<PrinterEntity> dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "sector", ignore = true)
    @Mapping(target = "countings", ignore = true)
    @Mapping(target = "active", ignore = true)
    void update(PrinterRequestDto dto,  @MappingTarget PrinterEntity printer);


}
