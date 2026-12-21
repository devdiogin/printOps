package br.com.diogin.printOps.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;

@RequiredArgsConstructor
public class CountingSchedulerService {

    private final CountingService countingService;

    @Scheduled(cron = "0 0 12 * * *", zone = "America/Sao_Paulo")
    public void collectDaily() {
        countingService.create();
    }
}
