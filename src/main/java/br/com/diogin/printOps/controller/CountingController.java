package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.CountingResponseDto;
import br.com.diogin.printOps.service.CountingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/counting")
@RequiredArgsConstructor
@Tag(name = "Contagens", description = "Gerenciamento de contagens de impressão")
public class CountingController {

    private final CountingService countingService;

    @PostMapping
    @Operation(summary = "Criar contagem", description = "Executa a contagem de impressões e registra o resultado.")
    @ApiResponse(responseCode = "201", description = "Contagem criada com sucesso")
    public void create() {
        countingService.create();
    }

    @GetMapping
    @Operation(summary = "Listar contagens", description = "Retorna as contagens de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Contagens listadas com sucesso")
    public ResponseEntity<Page<CountingResponseDto>> findAll(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(countingService.findAll(pageable));
    }

    @GetMapping("/printer/{printerName}")
    @Operation(summary = "Buscar contagem por impressora ",
            description = "Retorna a contagem da impressora com nome informado.")
    @ApiResponse(responseCode = "200", description = "Contagem encontrada")
    @ApiResponse(responseCode = "400", description = "Nome da impressora inválido", content = @Content)
    @ApiResponse(responseCode = "404", description = "Contagem não encontrada", content = @Content)
    public ResponseEntity<Page<CountingResponseDto>> findByPrinterNameIgnoreCase(@PathVariable String printerName, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(countingService.findByPrinterNameIgnoreCase(printerName, pageable));
    }

    @GetMapping("/printer/{printer}/referenceDate/{referenceDate}")
    @Operation(summary = "Buscar contagem por impressora e data de referência",
            description = "Retorna a contagem da impressora na data de referência informada.")
    @ApiResponse(responseCode = "200", description = "Contagem encontrada")
    @ApiResponse(responseCode = "400", description = "Data de referência inválida", content = @Content)
    @ApiResponse(responseCode = "404", description = "Contagem não encontrada", content = @Content)
    public ResponseEntity<CountingResponseDto> findByPrinterNameIgnoreCaseAndAndReferenceDate(@Parameter(description = "Identificação da impressora") @PathVariable String printer,
                                                                             @Parameter(description = "Data de referência no formato AAAA-MM-DD", example = "2026-12-01") @PathVariable LocalDate referenceDate) {
        return ResponseEntity.ok(countingService.findByPrinterNameIgnoreCaseAndAndReferenceDate(printer, referenceDate));
    }

    @GetMapping("/referenceDate/{referenceDate}")
    @Operation(summary = "Buscar contagens por data de referência",
            description = "Retorna, de forma paginada, as contagens da data de referência informada.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Data de referência inválida", content = @Content)
    public ResponseEntity<Page<CountingResponseDto>> findByReferenceDate(@Parameter(description = "Data de referência no formato AAAA-MM-DD", example = "2026-12-01") @PathVariable LocalDate referenceDate,
                                                                         @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(countingService.findByReferenceDate(referenceDate, pageable));
    }
}
