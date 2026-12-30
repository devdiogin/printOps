package br.com.diogin.printOps.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Clock;
import java.time.LocalDateTime;

@Entity
@Table(name = "occurence")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class OccurrenceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "printer_id", nullable = false)
    private PrinterEntity printer;

    @Enumerated(EnumType.STRING)
    @Column(name = "occurence_type", nullable = false, length = 40)
    private OccurrenceType occurrenceType;

    @Enumerated(EnumType.STRING)
    @Column(name = "occurence_status", nullable = false, length = 40)
    private OccurrenceStatus occurrenceStatus = OccurrenceStatus.OPEN;

    @Column(length = 250)
    private String observation;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        this.createdAt = LocalDateTime.now(Clock.systemDefaultZone());
    }
}
