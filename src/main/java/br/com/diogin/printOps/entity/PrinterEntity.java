package br.com.diogin.printOps.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Entity
@Table(name = "printer")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PrinterEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(length = 100, nullable = false, unique = true)
    private String name;

    @Column(length = 50, nullable = false, unique = true)
    private String ip;

    @Column(length = 50, nullable = false, unique = true)
    private String mac;

    @Column(length = 50, nullable = false, unique = true)
    private String serialNumber;

    @Column(length = 50, nullable = false)
    private String snmpCommunity;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Manufacturer manufacturer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sector_id", nullable = false)
    private SectorEntity sector;

    @OneToMany(mappedBy = "printer")
    private List<CountingEntity> countings;

    @OneToMany(mappedBy = "printer")
    private List<OccurrenceEntity> occurrences;

    @Column(nullable = false)
    private Boolean active = true;

    @PrePersist
    public void prePersist() {
        if (this.active == null) {
            this.active = true;
        }
    }
}
