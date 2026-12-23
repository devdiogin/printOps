package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.time.LocalDate;
import java.util.List;

public interface ReportRepository extends Repository<CountingEntity, Long> {

    @Query("""
        
        
    """)
    List<MonthlyReportResponseDto> findByMonth(LocalDate month);
}
