package br.com.diogin.printOps.controller;

import br.com.diogin.printOps.service.CountingService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/counting")
@RequiredArgsConstructor
@Tag(name = "Contador")
public class CountingController {

    private final CountingService countingService;

    @PostMapping("/collect")
    public void create() {
        countingService.create();
    }
}
