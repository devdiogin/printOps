package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.OccurrenceRequestDto;
import br.com.diogin.printOps.dto.OccurrenceResponseDto;
import br.com.diogin.printOps.entity.OccurrenceStatus;
import br.com.diogin.printOps.entity.OccurrenceType;
import br.com.diogin.printOps.service.OccurrenceService;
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

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/occurrence")
@RequiredArgsConstructor
@Tag(name = "Ocorrências", description = "Gerenciamento de ocorrências das impressoras")
public class OccurrenceController {

    private final OccurrenceService occurrenceService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Criar ocorrência", description = "Registra uma nova ocorrência de impressora.")
    @ApiResponse(responseCode = "201", description = "Ocorrência criada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    public OccurrenceResponseDto create(@RequestBody @Valid OccurrenceRequestDto dto) {
        return occurrenceService.create(dto);
    }

    @GetMapping
    @Operation(summary = "Listar ocorrências", description = "Retorna as ocorrências de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Ocorrências listadas com sucesso")
    public ResponseEntity<Page<OccurrenceResponseDto>> findAll(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(occurrenceService.findAll(pageable));
    }

    @GetMapping("/printer/{printer}")
    @Operation(summary = "Buscar ocorrências por impressora", description = "Retorna, de forma paginada, as ocorrências da impressora informada.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<Page<OccurrenceResponseDto>> findByPrinter(@PathVariable String printer, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(occurrenceService.findByPrinter(printer, pageable));
    }

    @GetMapping("/occurrenceType/{occurrenceType}")
    @Operation(summary = "Buscar ocorrências por tipo", description = "Retorna, de forma paginada, as ocorrências do tipo informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Tipo de ocorrência inválido", content = @Content)
    public ResponseEntity<Page<OccurrenceResponseDto>> findByOccurrenceType(@PathVariable OccurrenceType occurrenceType, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(occurrenceService.findByOccurrenceType(occurrenceType, pageable));
    }

    @GetMapping("/occurrenceStatus/{occurrenceStatus}")
    @Operation(summary = "Buscar ocorrências por status", description = "Retorna, de forma paginada, as ocorrências com o status informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Status de ocorrência inválido", content = @Content)
    public ResponseEntity<Page<OccurrenceResponseDto>> findByOccurrenceType(@PathVariable OccurrenceStatus occurrenceStatus, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(occurrenceService.findByOccurrenceStatus(occurrenceStatus, pageable));
    }

    @GetMapping("/createdAt/{createdAt}")
    @Operation(summary = "Buscar ocorrências por data de criação", description = "Retorna as ocorrências criadas na data informada.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Data inválida", content = @Content)
    public ResponseEntity<List<OccurrenceResponseDto>> findByCreatedAt(@PathVariable LocalDate createdAt) {
        return ResponseEntity.ok(occurrenceService.findByCreatedAt(createdAt));
    }

    @PatchMapping("/{id}/resolved")
    @Operation(summary = "Atualizar status da ocorrência", description = "Atualiza o status da ocorrência existente")
    @ApiResponse(responseCode = "200", description = "Ocorrência atualizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    @ApiResponse(responseCode = "404", description = "Ocorrência não encontrada", content = @Content)
    public ResponseEntity<OccurrenceResponseDto> update(@PathVariable Long id) {
        return ResponseEntity.ok(occurrenceService.update(id));
    }

    @DeleteMapping("/{id}/cancelled")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancelar ocorrência", description = "Cancela a ocorrência informada.")
    @ApiResponse(responseCode = "204", description = "Ocorrência cancelada com sucesso")
    @ApiResponse(responseCode = "404", description = "Ocorrência não encontrada", content = @Content)
    public void delete(@PathVariable Long id) {
        occurrenceService.delete(id);
    }
}
