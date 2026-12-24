package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;

//    public List<MonthlyReportResponseDto> findByMonth(LocalDate month) {
//        return null;
//    }
}
