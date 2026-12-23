package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.PrinterRequestDto;
import br.com.diogin.printOps.dto.PrinterResponseDto;
import br.com.diogin.printOps.entity.Manufacturer;
import br.com.diogin.printOps.entity.PrinterEntity;
import br.com.diogin.printOps.entity.SectorEntity;
import br.com.diogin.printOps.exception.PrinterDuplicateException;
import br.com.diogin.printOps.exception.PrinterNotFoundException;
import br.com.diogin.printOps.exception.SectorNotFoundException;
import br.com.diogin.printOps.mapper.PrinterMapper;
import br.com.diogin.printOps.repository.PrinterRepository;
import br.com.diogin.printOps.repository.SectorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PrinterService {

    private final PrinterRepository printerRepository;
    private final SectorRepository sectorRepository;
    private final PrinterMapper printerMapper;

    private static final String PRINTER_NOT_FOUND = "Impressora não encontrada";
    private static final String SECTOR_NOT_FOUND = "Setor não enconrado";
    private static final String PRINTER_DUPLICATE_NAME =  "Impressora com Nome informado já cadastrado";
    private static final String PRINTER_DUPLICATE_IP = "Impressora com IP informado já cadastrado";
    private static final String PRINTER_DUPLICATE_MAC = "Impressora com MAC informado já cadastrado";
    private static final String PRINTER_DUPLICATE_SERIAL= "Impressora com serial informado já cadastrado";

    @Transactional
    public PrinterResponseDto create(PrinterRequestDto dto) {
        SectorEntity sector = sectorRepository.findById(dto.sectorId())
                .orElseThrow(() -> new SectorNotFoundException(SECTOR_NOT_FOUND));

        if (printerRepository.existsByNameIgnoreCase(dto.name())) {
            throw new PrinterDuplicateException(PRINTER_DUPLICATE_NAME);
        }
        if (printerRepository.existsByIp(dto.ip())) {
            throw new PrinterDuplicateException(PRINTER_DUPLICATE_IP);
        }
        if (printerRepository.existsByMac(dto.mac())) {
            throw new PrinterDuplicateException(PRINTER_DUPLICATE_MAC);
        }
        if (printerRepository.existsBySerialNumber(dto.serialNumber())) {
            throw new PrinterDuplicateException(PRINTER_DUPLICATE_SERIAL);
        }

        PrinterEntity printer = printerMapper.toEntity(dto);
        printer.setMac(dto.mac().toUpperCase(Locale.ROOT));
        printer.setSector(sector);
        printerRepository.save(printer);
        return printerMapper.toResponse(printer);
    }

    @Transactional(readOnly = true)
    public Page<PrinterResponseDto> findAll(Pageable pageable) {
        return printerRepository.findAllByOrderByNameAsc(pageable)
                .map(printerMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<PrinterResponseDto> findAllByActiveTrue(Pageable pageable) {
        return printerRepository.findAllByActiveTrue(pageable)
                .map(printerMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<PrinterResponseDto> findAllByActiveFalse(Pageable pageable) {
        return printerRepository.findAllByActiveFalse(pageable)
                .map(printerMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public PrinterResponseDto findById(Long id) {
        PrinterEntity printer = printerRepository.findById(id)
                .orElseThrow(() -> new PrinterNotFoundException(PRINTER_NOT_FOUND));

        return printerMapper.toResponse(printer);
    }

    @Transactional(readOnly = true)
    public List<PrinterResponseDto> findByName(String name) {
        List<PrinterEntity> printers = printerRepository.findByNameContainingIgnoreCase(name);
        if (printers.isEmpty()) {
            throw new PrinterNotFoundException(PRINTER_NOT_FOUND);
        }

        return printerMapper.toResponseList(printers);
    }

    @Transactional(readOnly = true)
    public List<PrinterResponseDto> findByIp(String ip) {
        List<PrinterEntity> printers = printerRepository.findByIpContainingIgnoreCase(ip);
        if (printers.isEmpty()) {
            throw new PrinterNotFoundException(PRINTER_NOT_FOUND);
        }

        return printerMapper.toResponseList(printers);
    }

    @Transactional(readOnly = true)
    public List<PrinterResponseDto> findBySector(String sector) {
        List<PrinterEntity> printers = printerRepository.findBySectorContainingIgnoreCase(sector);
        if (printers.isEmpty()) {
            throw new PrinterNotFoundException(PRINTER_NOT_FOUND);
        }

        return printerMapper.toResponseList(printers);
    }

    @Transactional(readOnly = true)
    public Page<PrinterResponseDto> findByFactory(String factory, Pageable pageable) {
        return printerRepository.findBySectorFactoryNameContainingIgnoreCase(factory, pageable)
                .map(printerMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<PrinterResponseDto> findByManufacturer(Manufacturer manufacturer, Pageable pageable) {
        return printerRepository.findByManufacturer(manufacturer, pageable)
                .map(printerMapper::toResponse);
    }

    @Transactional
    public PrinterResponseDto update(Long id, PrinterRequestDto dto) {
        PrinterEntity printer = printerRepository.findById(id)
                .orElseThrow(() -> new  PrinterNotFoundException(PRINTER_NOT_FOUND));

        printerMapper.update(dto, printer);
        return printerMapper.toResponse(printer);
    }

    @Transactional
    public void active(Long id) {
        PrinterEntity printer = printerRepository.findById(id)
                .orElseThrow(() -> new  PrinterNotFoundException(PRINTER_NOT_FOUND));
        printer.setActive(true);
    }

    @Transactional
    public void deactivate(Long id) {
        PrinterEntity printer = printerRepository.findById(id)
                .orElseThrow(() -> new  PrinterNotFoundException(PRINTER_NOT_FOUND));
        printer.setActive(false);
    }
}
