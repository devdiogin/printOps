package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.CountingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CountingRepository extends JpaRepository<CountingEntity, Long> {
}
