package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.hibernate.query.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/report")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/month/{month}")
    public ResponseEntity<List<MonthlyReportResponseDto>> findByMonth(@PathVariable LocalDate month) {
        return ResponseEntity.ok(reportService.findByMonth(month));
    }
}
