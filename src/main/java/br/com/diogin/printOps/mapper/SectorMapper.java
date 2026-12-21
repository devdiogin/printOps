package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.SectorRequestDto;
import br.com.diogin.printOps.dto.SectorResponseDto;
import br.com.diogin.printOps.entity.SectorEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring", uses = {FactoryMapper.class})
public interface SectorMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "factory", ignore = true)
    @Mapping(target = "printers", ignore = true)
    @Mapping(target = "active", ignore = true)
    SectorEntity toEntity(SectorRequestDto dto);

    @Mapping(source = "factory.name", target = "factoryName")
    SectorResponseDto toResponse(SectorEntity sector);

    @Mapping(source = "factory.name", target = "factoryName")
    List<SectorResponseDto> toResponseList(List<SectorEntity> sector);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "factory", ignore = true)
    @Mapping(target = "printers", ignore = true)
    @Mapping(target = "active", ignore = true)
    void update(SectorRequestDto dto, @MappingTarget SectorEntity sector);
}
