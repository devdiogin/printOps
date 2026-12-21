package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.PrinterResponseDto;
import br.com.diogin.printOps.dto.SectorRequestDto;
import br.com.diogin.printOps.entity.PrinterEntity;
import br.com.diogin.printOps.mapper.PrinterMapper;
import br.com.diogin.printOps.repository.PrinterRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PrinterService {

    private final PrinterRepository printerRepository;
    private final PrinterMapper printerMapper;

    private static final String PRINTER_NOT_FOUND = "Impressora não encontrada";
    private static final String PRINTER_DUPLICATE_NAME =  "Impressora com Nome informado já cadastrado";
    private static final String PRINTER_DUPLICATE_IP = "Impressora com IP informado já cadastrado";
    private static final String PRINTER_DUPLICATE_MAC = "Impressora com MAC informado já cadastrado";
    private static final String PRINTER_DUPLICATE_SERIAL= "Impressora com serial informado já cadastrado";

    @Transactional
    public PrinterResponseDto create(SectorRequestDto dto) {
        if (printerRepository.existsByNameIgnoreCase(dto.name())) {
            throw new
        }

    }
}
