package br.com.diogin.printOps.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.*;

@Entity
@Table(name = "counting", uniqueConstraints = @UniqueConstraint(
        name = "uk_counting_printer_date",
        columnNames = {"printer_id", "reference_date"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString
public class CountingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "printer_id", nullable = false)
    private PrinterEntity printer;

    @Column(nullable = false, name = "reference_date")
    private LocalDate referenceDate;

    @Column(name = "total_counter")
    private Long totalCounter;

    @Column(name = "mono_counter")
    private Long monoCounter;

    @Column(name = "color_counter")
    private Long colorCounter;

    @Column(nullable = false)
    private LocalDateTime collectedAt;

    @PrePersist
    public void prePersist() {
        this.collectedAt = LocalDateTime.now(Clock.systemDefaultZone());
    }
}
