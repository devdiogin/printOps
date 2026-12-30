package br.com.diogin.printOps.exception;

public class FactoryNotFoundException extends RuntimeException {
    public FactoryNotFoundException(String message) {
        super(message);
    }
}
