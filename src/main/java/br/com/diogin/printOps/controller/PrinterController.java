package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.PrinterRequestDto;
import br.com.diogin.printOps.dto.PrinterResponseDto;
import br.com.diogin.printOps.dto.SectorResponseDto;
import br.com.diogin.printOps.entity.Manufacturer;
import br.com.diogin.printOps.service.PrinterService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
    @Operation(summary = "Criar impressora", description = "Cadastra uma nova impressora.")
    @ApiResponse(responseCode = "201", description = "Impressora criada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    public PrinterResponseDto create(@RequestBody @Valid PrinterRequestDto dto) {
        return printerService.create(dto);
    }

    @GetMapping
    @Operation(summary = "Listar impressoras", description = "Retorna as impressoras de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Impressoras listadas com sucesso")
    public ResponseEntity<Page<PrinterResponseDto>> findAll(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(printerService.findAll(pageable));
    }

    @GetMapping("/active")
    @Operation(summary = "Listar impressoras ativas", description = "Retorna as impressoras ativas de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Impressoras listadas com sucesso")
    public ResponseEntity<Page<PrinterResponseDto>> findAllByActiveTrue(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(printerService.findAllByActiveTrue(pageable));
    }

    @GetMapping("/inative")
    @Operation(summary = "Listar impressoras inativas", description = "Retorna as impressoras inativas de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Impressoras listadas com sucesso")
    public ResponseEntity<Page<PrinterResponseDto>> findAllByActiveFalse(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(printerService.findAllByActiveFalse(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar impressora por ID", description = "Retorna a impressora correspondente ao ID informado.")
    @ApiResponse(responseCode = "200", description = "Impressora encontrada")
    @ApiResponse(responseCode = "404", description = "Impressora não encontrada", content = @Content)
    public ResponseEntity<PrinterResponseDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(printerService.findById(id));
    }

    @GetMapping("/name/{name}")
    @Operation(summary = "Buscar impressoras por nome", description = "Retorna as impressoras que correspondem ao nome informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<List<PrinterResponseDto>> findByName(@PathVariable String name) {
        return ResponseEntity.ok(printerService.findByName(name));
    }

    @GetMapping("/ip/{ip}")
    @Operation(summary = "Buscar impressoras por IP", description = "Retorna as impressoras que correspondem ao IP informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<List<PrinterResponseDto>> findByIp(@PathVariable String ip) {
        return ResponseEntity.ok(printerService.findByIp(ip));
    }

    @GetMapping("/sector/{sector}")
    @Operation(summary = "Buscar impressoras por setor", description = "Retorna as impressoras que correspondem ao setor informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<List<PrinterResponseDto>> findBySector(@PathVariable String sector) {
        return ResponseEntity.ok(printerService.findBySector(sector));
    }

    @GetMapping("/factory/{factoryName}")
    @Operation(summary = "Buscar impressoras por fábrica", description = "Retorna os impressoras que correspondem a fabrica informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<Page<PrinterResponseDto>> findByFactory(@PathVariable String factoryName, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(printerService.findByFactory(factoryName, pageable));
    }

    @GetMapping("/manufacturer/{manufacturer}")
    @Operation(summary = "Buscar impressoras por fabricante", description = "Retorna, de forma paginada, as impressoras do fabricante informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<Page<PrinterResponseDto>> findByManufacturer(@PathVariable Manufacturer manufacturer, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(printerService.findByManufacturer(manufacturer, pageable));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar impressora", description = "Atualiza os dados de uma impressora existente.")
    @ApiResponse(responseCode = "200", description = "Impressora atualizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    @ApiResponse(responseCode = "404", description = "Impressora não encontrada", content = @Content)
    public ResponseEntity<PrinterResponseDto> update(@PathVariable Long id, @RequestBody PrinterRequestDto dto) {
        return ResponseEntity.ok(printerService.update(id, dto));
    }

    @PatchMapping("/{id}/active")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Ativar impressora", description = "Marca a impressora como ativa.")
    @ApiResponse(responseCode = "204", description = "Impressora ativada com sucesso")
    public void active(@PathVariable Long id) {
        printerService.active(id);
    }

    @DeleteMapping("/{id}/deactivate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativar impressora", description = "Marca a impressora como inativa.")
    @ApiResponse(responseCode = "204", description = "Impressora desativada com sucesso")
    @ApiResponse(responseCode = "404", description = "Impressora não encontrada", content = @Content)
    public void deactivate(@PathVariable Long id) {
        printerService.deactivate(id);
    }
}
