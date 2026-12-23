package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.OccurrenceResponseDto;
import br.com.diogin.printOps.dto.OccurrenceRequestDto;
import br.com.diogin.printOps.entity.OccurrenceEntity;
import br.com.diogin.printOps.entity.OccurrenceStatus;
import br.com.diogin.printOps.entity.OccurrenceType;
import br.com.diogin.printOps.entity.PrinterEntity;
import br.com.diogin.printOps.exception.OccurrenceCancelledException;
import br.com.diogin.printOps.exception.OccurrenceNotFoundException;
import br.com.diogin.printOps.exception.PrinterNotFoundException;
import br.com.diogin.printOps.mapper.OccurrenceMapper;
import br.com.diogin.printOps.repository.OccurrenceRepository;
import br.com.diogin.printOps.repository.PrinterRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OccurrenceService {

    private final OccurrenceRepository occurrenceRepository;
    private final OccurrenceMapper occurrenceMapper;
    private final PrinterRepository printerRepository;

    private static final String PRINTER_NOT_FOUND = "Impressora não econtrada";
    private static final String OCCURRENCE_NOT_FOUND = "Ocorrência não econtrada";
    private static final String OCCURRENCE_CANCELLED = "Ocorrência já cancelada";

    @Transactional
    public OccurrenceResponseDto create(@Valid OccurrenceRequestDto dto) {
        PrinterEntity printer = printerRepository.findById(dto.printerId())
                .orElseThrow(() -> new PrinterNotFoundException(PRINTER_NOT_FOUND));

        OccurrenceEntity occurrence = occurrenceMapper.toEntity(dto);
        occurrence.setPrinter(printer);
        occurrenceRepository.save(occurrence);

        return occurrenceMapper.toResponse(occurrence);
    }

    @Transactional(readOnly = true)
    public Page<OccurrenceResponseDto> findAll(Pageable pageable) {
        return occurrenceRepository.findAll(pageable)
                .map(occurrenceMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<OccurrenceResponseDto> findByPrinter(String printer, Pageable pageable) {
        return occurrenceRepository.findByPrinter(printer, pageable)
                .map(occurrenceMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<OccurrenceResponseDto> findByOccurrenceType(OccurrenceType occurrenceType, Pageable pageable) {
        return occurrenceRepository.findByOccurrenceType(occurrenceType, pageable)
                .map(occurrenceMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<OccurrenceResponseDto> findByOccurrenceStatus(OccurrenceStatus occurrenceStatus, Pageable pageable) {
        return occurrenceRepository.findByOccurrenceStatus(occurrenceStatus, pageable)
                .map(occurrenceMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public List<OccurrenceResponseDto> findByCreatedAt(LocalDate createdAt) {
        List<OccurrenceEntity> occurrences = occurrenceRepository.findByCreatedAt(createdAt);
        if (occurrences.isEmpty()) {
            throw new OccurrenceNotFoundException(OCCURRENCE_NOT_FOUND);
        }

        return occurrenceMapper.toResponseList(occurrences);
    }

    @Transactional
    public OccurrenceResponseDto update(Long id) {
        OccurrenceEntity occurrence = occurrenceRepository.findById(id)
                .orElseThrow(() -> new OccurrenceNotFoundException(OCCURRENCE_NOT_FOUND));
        occurrence.setOccurrenceStatus(OccurrenceStatus.RESOLVED);

        return occurrenceMapper.toResponse(occurrence);
    }

    @Transactional
    public void delete(Long id) {
        OccurrenceEntity occurrence = occurrenceRepository.findById(id)
                .orElseThrow(() -> new OccurrenceNotFoundException(OCCURRENCE_NOT_FOUND));

        if (occurrence.getOccurrenceStatus().equals(OccurrenceStatus.CANCELED)) {
            throw new OccurrenceCancelledException(OCCURRENCE_CANCELLED);
        }

        occurrence.setOccurrenceStatus(OccurrenceStatus.CANCELED);
    }


}
