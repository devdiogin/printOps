package br.com.diogin.printOps.component;

import br.com.diogin.printOps.service.CountingService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CountingSchedulerComponent {

    private final CountingService countingService;

    @Scheduled(cron = "0 0 12 * * *", zone = "America/Sao_Paulo")
    public void collectDaily() {
        countingService.create();
    }
}
