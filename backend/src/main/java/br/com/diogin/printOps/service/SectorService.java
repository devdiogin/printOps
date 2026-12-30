package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.SectorRequestDto;
import br.com.diogin.printOps.dto.SectorResponseDto;
import br.com.diogin.printOps.entity.FactoryEntity;
import br.com.diogin.printOps.entity.SectorEntity;
import br.com.diogin.printOps.exception.FactoryNotFoundException;
import br.com.diogin.printOps.exception.SectorDuplicateException;
import br.com.diogin.printOps.exception.SectorNotFoundException;
import br.com.diogin.printOps.mapper.SectorMapper;
import br.com.diogin.printOps.repository.FactoryRepository;
import br.com.diogin.printOps.repository.SectorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SectorService {

    private final SectorRepository sectorRepository;
    private final FactoryRepository factoryRepository;
    private final SectorMapper sectorMapper;

    private static final String FACTORY_NOT_FOUND = "Fábrica não encontrada.";
    private static final String SECTOR_NOT_FOUND = "Setor não encontrado";
    private static final String SECTOR_DUPLICATE = "Setor duplicado";

    @Transactional
    public SectorResponseDto create(SectorRequestDto dto) {
        String name = dto.name().trim();

        FactoryEntity factory = factoryRepository.findById(dto.factoryId())
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));

        if (sectorRepository.existsByNameIgnoreCaseAndFactoryId(name, dto.factoryId())) {
            throw new SectorDuplicateException(SECTOR_DUPLICATE);
        }

        SectorEntity sector = sectorMapper.toEntity(dto);
        sector.setName(name);
        sector.setFactory(factory);
        return sectorMapper.toResponse(sectorRepository.save(sector));
    }

    @Transactional(readOnly = true)
    public Page<SectorResponseDto> findAllByOrderByNameAscFactoryNameAsc(Pageable pageable) {
        return sectorRepository.findAllByOrderByNameAscFactoryNameAsc(pageable)
                .map(sectorMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<SectorResponseDto> findAllByActiveTrue(Pageable pageable) {
        return sectorRepository.findAllByActiveTrueOrderByNameAsc(pageable)
                .map(sectorMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<SectorResponseDto> findAllByActiveFalse(Pageable pageable) {
        return sectorRepository.findAllByActiveFalseOrderByNameAsc(pageable)
                .map(sectorMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public SectorResponseDto findById(Long id) {
        SectorEntity sector = sectorRepository.findById(id)
                .orElseThrow(() -> new SectorNotFoundException(SECTOR_NOT_FOUND));

        return sectorMapper.toResponse(sector);
    }

    @Transactional(readOnly = true)
    public List<SectorResponseDto> findByName(String name) {
        List<SectorEntity> sectors = sectorRepository.findByNameContainingIgnoreCase(name);
        if (sectors.isEmpty()) {
            throw new SectorNotFoundException(SECTOR_NOT_FOUND);
        }

        return sectorMapper.toResponseList(sectors);
    }

    @Transactional(readOnly = true)
    public Page<SectorResponseDto> findByFactory(String factory, Pageable pageable) {
        return sectorRepository.findByFactoryNameContainingIgnoreCase(factory, pageable)
                .map(sectorMapper::toResponse);
    }

    @Transactional
    public SectorResponseDto update(Long id, SectorRequestDto dto) {
        SectorEntity sector = sectorRepository.findById(id)
                .orElseThrow(() -> new SectorNotFoundException(SECTOR_NOT_FOUND));

        FactoryEntity factory = factoryRepository.findById(dto.factoryId())
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));

        if (sectorRepository.existsByNameIgnoreCaseAndFactoryId(dto.name(), dto.factoryId())) {
            throw new SectorDuplicateException(SECTOR_DUPLICATE);
        }
        sectorMapper.update(dto, sector);
        sector.setFactory(factory);

        return sectorMapper.toResponse(sector);
    }

    @Transactional
    public void active(Long id) {
        SectorEntity sector = sectorRepository.findById(id)
                .orElseThrow(() -> new SectorNotFoundException(SECTOR_NOT_FOUND));
        sector.setActive(true);
    }

    @Transactional
    public void deactivate(Long id) {
        SectorEntity sector = sectorRepository.findById(id)
                .orElseThrow(() -> new SectorNotFoundException(SECTOR_NOT_FOUND));
        sector.setActive(false);
    }
}
