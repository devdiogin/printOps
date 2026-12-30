package br.com.diogin.printOps.exception;

import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Clock;
import java.time.LocalDateTime;

@RestControllerAdvice
public class GlobalExpectionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ResponseError> handleValidationExceptions(MethodArgumentNotValidException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.BAD_REQUEST,
                e.getBindingResult().getFieldErrors().stream()
                        .map(DefaultMessageSourceResolvable::getDefaultMessage)
                        .toList()
                        .toString()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(FactoryNotFoundException.class)
    public ResponseEntity<ResponseError> handleFactoryNotFound(FactoryNotFoundException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.NOT_FOUND,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(FactoryDuplicateException.class)
    public ResponseEntity<ResponseError> handleFactoryDuplicate(FactoryDuplicateException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.CONFLICT,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }

    @ExceptionHandler(SectorNotFoundException.class)
    public ResponseEntity<ResponseError> handleSectorNotFound(SectorNotFoundException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.NOT_FOUND,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(SectorDuplicateException.class)
    public ResponseEntity<ResponseError> handleSectorDuplicate(SectorDuplicateException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.CONFLICT,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }

    @ExceptionHandler(PrinterNotFoundException.class)
    public ResponseEntity<ResponseError> handlePrinterNotFound(PrinterNotFoundException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.NOT_FOUND,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(PrinterDuplicateException.class)
    public ResponseEntity<ResponseError> handleSectorDuplicate(PrinterDuplicateException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.CONFLICT,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }

    @ExceptionHandler(CountingNotFoundException.class)
    public ResponseEntity<ResponseError> handleCountingNotFound(CountingNotFoundException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.NOT_FOUND,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ResponseError> handleCountingFailled(IllegalStateException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.REQUEST_TIMEOUT,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.REQUEST_TIMEOUT).body(response);
    }

    @ExceptionHandler(OccurrenceNotFoundException.class)
    public ResponseEntity<ResponseError> handleOccurrenceNotFound(OccurrenceNotFoundException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.NOT_FOUND,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(OccurrenceCancelledException.class)
    public ResponseEntity<ResponseError> handleOccurrenceCancelled(OccurrenceCancelledException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.CONFLICT,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }

    @ExceptionHandler(InvalidPeriodException.class)
    public ResponseEntity<ResponseError> handleOccurrenceCancelled(InvalidPeriodException e) {
        var response = new ResponseError(
                LocalDateTime.now(Clock.systemDefaultZone()),
                HttpStatus.BAD_REQUEST,
                e.getMessage()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }
}
