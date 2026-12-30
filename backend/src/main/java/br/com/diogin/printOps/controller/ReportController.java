package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.EvolutionReportResponseDto;
import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/report")
@RequiredArgsConstructor
@Tag(name = "Relatórios", description = "Relatórios de impressão")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/month/{of}/{until}")
    @Operation(summary = "Buscar relatório mensal por período",
            description = "Retorna o relatório de cada mês dentro do período informado.")
    @ApiResponse(responseCode = "200", description = "Relatório gerado com sucesso")
    @ApiResponse(responseCode = "400", description = "Período inválido", content = @Content)
    public ResponseEntity<List<MonthlyReportResponseDto>> findByMonth(@Parameter(description = "Mês inicial no formato AAAA-MM", example = "2026-01") @PathVariable YearMonth of,
                                                                      @Parameter(description = "Mês final no formato AAAA-MM", example = "2026-12") @PathVariable YearMonth until) {
        return ResponseEntity.ok(reportService.findByMonth(of, until));
    }

    @GetMapping("/evolution/{until}/{month}")
    @Operation(summary = "Buscar evolução do consumo",
            description = "Retorna a evolução do consumo das impressoras nos últimos meses a partir do mês informado.")
    @ApiResponse(responseCode = "200", description = "Evolução gerada com sucesso")
    @ApiResponse(responseCode = "400", description = "Mês inválido ou período não suportado", content = @Content)
    public ResponseEntity<List<EvolutionReportResponseDto>> findByEvolution(@Parameter(description = "Último mês da evolução, no formato AAAA-MM", example = "2026-12") @PathVariable YearMonth until,
                                                                            @Parameter(description = "Quantidade de meses analisados", schema = @Schema(allowableValues = {"3", "6", "12", "24"})) @PathVariable Integer month) {
        return ResponseEntity.ok(reportService.findByEvolution(until, month));
    }
}
