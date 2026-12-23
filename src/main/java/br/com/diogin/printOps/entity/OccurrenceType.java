package br.com.diogin.printOps.entity;

public enum OccurrenceType {
    PAPER_JAM,            // atolamento de papel
    PAPER_FEED_FAILURE,   // falha na alimentação/tração
    PRINT_QUALITY,        // manchas, falhas, impressão fraca
    TONER_OR_DRUM_FAULT,  // toner/cilindro/fusor
    NETWORK_CONNECTION,   // sem comunicação na rede
    HARDWARE_FAILURE,     // defeito físico
    FIRMWARE_ERROR,       // erro de sistema/firmware
    OTHER                 // exige observação
}
