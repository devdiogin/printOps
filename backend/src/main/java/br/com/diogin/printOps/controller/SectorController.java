package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.SectorRequestDto;
import br.com.diogin.printOps.dto.SectorResponseDto;
import br.com.diogin.printOps.service.SectorService;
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
@RequestMapping("/sector")
@RequiredArgsConstructor
@Tag(name = "Setores", description = "Gerenciamento de setores")
public class SectorController {

    private final SectorService sectorService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Criar setor", description = "Cadastra um novo setor.")
    @ApiResponse(responseCode = "201", description = "Setor criado com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    public SectorResponseDto create(@RequestBody @Valid SectorRequestDto dto) {
        return sectorService.create(dto);
    }

    @GetMapping
    @Operation(summary = "Listar setores", description = "Retorna os setores de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Setores listados com sucesso")
    public ResponseEntity<Page<SectorResponseDto>> findAllByOrderByNameAscFactoryNameAsc(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(sectorService.findAllByOrderByNameAscFactoryNameAsc(pageable));
    }

    @GetMapping("/active")
    @Operation(summary = "Listar setores ativos", description = "Retorna os setores ativo de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Setores ativos listados com sucesso")
    public ResponseEntity<Page<SectorResponseDto>> findAllByActiveTrue(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(sectorService.findAllByActiveTrue(pageable));
    }

    @GetMapping("/inative")
    @Operation(summary = "Listar setores inativos", description = "Retorna os setores inativos de forma paginada.")
    @ApiResponse(responseCode = "200", description = "Setores ativos listados com sucesso")
    public ResponseEntity<Page<SectorResponseDto>> findAllByActiveFalse(@PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(sectorService.findAllByActiveFalse(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar setor por ID", description = "Retorna o setor correspondente ao ID informado.")
    @ApiResponse(responseCode = "200", description = "Setor encontrado")
    @ApiResponse(responseCode = "404", description = "Setor não encontrado", content = @Content)
    public ResponseEntity<SectorResponseDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(sectorService.findById(id));
    }

    @GetMapping("/name/{name}")
    @Operation(summary = "Buscar setores por nome", description = "Retorna os setores que correspondem ao nome informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<List<SectorResponseDto>> findByName(@PathVariable String name) {
        return ResponseEntity.ok(sectorService.findByName(name));
    }

    @GetMapping("/factory/{factory}")
    @Operation(summary = "Buscar setores por fábrica", description = "Retorna os setores que correspondem a fabrica informado.")
    @ApiResponse(responseCode = "200", description = "Busca realizada com sucesso")
    public ResponseEntity<Page<SectorResponseDto>> findByFactory(@PathVariable String factory, @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(sectorService.findByFactory(factory, pageable));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Atualizar setor", description = "Atualiza os dados de um setor existente.")
    @ApiResponse(responseCode = "200", description = "Setor atualizado com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    @ApiResponse(responseCode = "404", description = "Setor não encontrado", content = @Content)
    public ResponseEntity<SectorResponseDto> update(@PathVariable Long id, @RequestBody @Valid SectorRequestDto dto) {
        return ResponseEntity.ok(sectorService.update(id, dto));
    }

    @PatchMapping("/{id}/active")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Ativar setor", description = "Marca o setor como ativo.")
    @ApiResponse(responseCode = "204", description = "Setor ativado com sucesso")
    @ApiResponse(responseCode = "404", description = "Setor não encontrado", content = @Content)
    public void active(@PathVariable Long id) {
        sectorService.active(id);
    }

    @DeleteMapping("/{id}/deactivate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativar setor", description = "Marca o setor como inativo.")
    @ApiResponse(responseCode = "204", description = "Setor desativado com sucesso")
    @ApiResponse(responseCode = "404", description = "Setor não encontrado", content = @Content)
    public void deactivate(@PathVariable Long id) {
        sectorService.deactivate(id);
    }
}
