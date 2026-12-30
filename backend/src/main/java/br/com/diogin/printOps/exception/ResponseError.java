package br.com.diogin.printOps.exception;

import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;

public record ResponseError(LocalDateTime time, HttpStatus httpStatus, Object message) {
}
