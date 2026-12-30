package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.FactoryRequestDto;
import br.com.diogin.printOps.dto.FactoryResponseDto;
import br.com.diogin.printOps.service.FactoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/factory")
@RequiredArgsConstructor
@Tag(name = "Fábricas", description = "Gerenciamento de fábricas")
public class FactoryController {

    private final FactoryService factoryService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Criar fábrica", description = "Cadastra uma nova fábrica.")
    @ApiResponse(responseCode = "201", description = "Fábrica criada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    public FactoryResponseDto create(@RequestBody @Valid FactoryRequestDto dto) {
        return factoryService.create(dto);
    }

    @GetMapping
    @Operation(summary = "Listar fábricas", description = "Retorna todas as fábricas.")
    @ApiResponse(responseCode = "200", description = "Fábricas listadas com sucesso")
    public ResponseEntity<List<FactoryResponseDto>> findAll() {
        return ResponseEntity.ok(factoryService.findAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar fábrica por ID", description = "Retorna a fábrica correspondente ao ID informado.")
    @ApiResponse(responseCode = "200", description = "Fábrica encontrada")
    @ApiResponse(responseCode = "404", description = "Fábrica não encontrada", content = @Content)
    public ResponseEntity<FactoryResponseDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(factoryService.findById(id));
    }

    @GetMapping("/name/{name}")
    @Operation(summary = "Buscar fábrica por nome", description = "Retorna a fábrica correspondente ao nome informado.")
    @ApiResponse(responseCode = "200", description = "Fábrica encontrada")
    @ApiResponse(responseCode = "404", description = "Fábrica não encontrada", content = @Content)
    public ResponseEntity<FactoryResponseDto> findByName(@PathVariable String name) {
        return ResponseEntity.ok(factoryService.findByName(name));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Atualizar fábrica", description = "Atualiza o nome de uma fábrica existente.")
    @ApiResponse(responseCode = "200", description = "Fábrica atualizada com sucesso")
    @ApiResponse(responseCode = "400", description = "Dados inválidos", content = @Content)
    @ApiResponse(responseCode = "404", description = "Fábrica não encontrada", content = @Content)
    public ResponseEntity<FactoryResponseDto> update(@PathVariable Long id, @RequestBody @Valid FactoryRequestDto dto) {
        return ResponseEntity.ok(factoryService.update(id, dto));
    }

    @PatchMapping("/{id}/active")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Ativar fábrica", description = "Marca a fábrica como ativa.")
    @ApiResponse(responseCode = "204", description = "Fábrica ativada com sucesso")
    @ApiResponse(responseCode = "404", description = "Fábrica não encontrada", content = @Content)
    public void active(@PathVariable Long id) {
        factoryService.active(id);
    }

    @DeleteMapping("/{id}/deactivate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativar fábrica", description = "Marca a fábrica como inativa.")
    @ApiResponse(responseCode = "204", description = "Fábrica desativada com sucesso")
    @ApiResponse(responseCode = "404", description = "Fábrica não encontrada", content = @Content)
    public void deactivate(@PathVariable Long id) {
        factoryService.deactivate(id);
    }
}
