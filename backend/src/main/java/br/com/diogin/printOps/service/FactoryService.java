package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.FactoryRequestDto;
import br.com.diogin.printOps.dto.FactoryResponseDto;
import br.com.diogin.printOps.entity.FactoryEntity;
import br.com.diogin.printOps.exception.FactoryDuplicateException;
import br.com.diogin.printOps.exception.FactoryNotFoundException;
import br.com.diogin.printOps.mapper.FactoryMapper;
import br.com.diogin.printOps.repository.FactoryRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FactoryService {

    private final FactoryRepository factoryRepository;
    private final FactoryMapper factoryMapper;

    private static final String FACTORY_NOT_FOUND = "Fábrica não encontrada.";
    private static final String FACTORY_DUPLICATE = "Fábrica já cadastrada.";

    @Transactional
    public FactoryResponseDto create(@Valid FactoryRequestDto dto) {
        String name = dto.name().trim();

        if (Boolean.TRUE.equals(factoryRepository.existsByName(name))) {
            throw new FactoryDuplicateException(FACTORY_DUPLICATE);
        }

        FactoryEntity factory = factoryMapper.toEntity(dto);
        factory.setName(name);
        factoryRepository.save(factory);
        return factoryMapper.toResponse(factory);
    }

    @Transactional(readOnly = true)
    public List<FactoryResponseDto> findAll() {
        List<FactoryEntity> factories = factoryRepository.findAll();
        if (factories.isEmpty()) {
            throw new FactoryNotFoundException(FACTORY_NOT_FOUND);
        }
        return factoryMapper.toResponseList(factories);
    }

    @Transactional(readOnly = true)
    public FactoryResponseDto findById(Long id) {
        FactoryEntity factory = factoryRepository.findById(id)
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));
        return factoryMapper.toResponse(factory);
    }

    @Transactional(readOnly = true)
    public FactoryResponseDto findByName(String name) {
        FactoryEntity factory = factoryRepository.findByNameContainingIgnoreCase(name)
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));
        return factoryMapper.toResponse(factory);
    }

    @Transactional
    public FactoryResponseDto update(Long id, FactoryRequestDto dto) {
        FactoryEntity factory = factoryRepository.findById(id)
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));

        if (Boolean.TRUE.equals(factoryRepository.existsByName(dto.name()))) {
            throw new FactoryDuplicateException(FACTORY_DUPLICATE);
        }

        factoryMapper.update(dto, factory);
        return factoryMapper.toResponse(factory);
    }

    @Transactional
    public void active(Long id) {
        FactoryEntity factory = factoryRepository.findById(id)
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));
        factory.setActive(true);
        factoryRepository.save(factory);
    }

    @Transactional
    public void deactivate(Long id) {
        FactoryEntity factory = factoryRepository.findById(id)
                .orElseThrow(() -> new FactoryNotFoundException(FACTORY_NOT_FOUND));
        factory.setActive(Boolean.FALSE);
        factoryRepository.save(factory);
    }
}
