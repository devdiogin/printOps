package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/report")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/month/{of}/{until}")
    public List<MonthlyReportResponseDto> findByMonth(@PathVariable YearMonth of, @PathVariable YearMonth until) {
        return reportService.findByMonth(of, until);
    }
}
