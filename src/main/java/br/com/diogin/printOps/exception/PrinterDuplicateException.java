package br.com.diogin.printOps.exception;

public class PrinterDuplicateException extends RuntimeException {
    public PrinterDuplicateException(String message) {
        super(message);
    }
}
