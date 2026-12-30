package br.com.diogin.printOps;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PrintOpsApplication {

	public static void main(String[] args) {
		SpringApplication.run(PrintOpsApplication.class, args);
	}

}
