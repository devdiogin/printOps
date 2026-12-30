package br.com.diogin.printOps.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sector", uniqueConstraints = @UniqueConstraint(name = "uk_sector_factory_name", columnNames = {"factory_id", "name"}))
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class SectorEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(length = 100,  nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factory_id", nullable = false)
    private FactoryEntity factory;

    @OneToMany(mappedBy = "sector")
    private List<PrinterEntity> printers = new ArrayList<>();

    @Column(nullable = false)
    private Boolean active = true;
}
