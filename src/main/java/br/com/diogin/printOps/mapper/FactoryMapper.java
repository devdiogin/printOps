package br.com.diogin.printOps.mapper;

import br.com.diogin.printOps.dto.FactoryRequestDto;
import br.com.diogin.printOps.dto.FactoryResponseDto;
import br.com.diogin.printOps.entity.FactoryEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring")
public interface FactoryMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "sectors", ignore = true)
    @Mapping(target = "active", ignore = true)
    FactoryEntity toEntity(FactoryRequestDto dto);

    FactoryResponseDto toResponse(FactoryEntity factory);

    List<FactoryResponseDto> toResponseList(List<FactoryEntity> factory);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "sectors", ignore = true)
    @Mapping(target = "active", ignore = true)
    void update(FactoryRequestDto dto, @MappingTarget FactoryEntity factory);
}
