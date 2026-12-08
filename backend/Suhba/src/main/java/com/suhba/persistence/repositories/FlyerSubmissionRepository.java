package com.suhba.persistence.repositories;

import com.suhba.persistence.entities.FlyerSubmissionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FlyerSubmissionRepository extends JpaRepository<FlyerSubmissionEntity, Long> {

    List<FlyerSubmissionEntity> findAllByOrderByCreatedAtAsc();
}
