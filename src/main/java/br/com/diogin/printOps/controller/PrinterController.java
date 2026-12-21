package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.PrinterResponseDto;
import br.com.diogin.printOps.dto.SectorRequestDto;
import br.com.diogin.printOps.service.PrinterService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/printer")
@RequiredArgsConstructor
@Tag(name = "Impressoras", description = "Gerenciamento de impressoras")
public class PrinterController {

    private final PrinterService printerService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PrinterResponseDto create(@RequestBody @Valid SectorRequestDto dto) {
        return printerService.create(dto);
    }
}
