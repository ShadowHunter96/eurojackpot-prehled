package cz.allwyn.dashboard.persistence;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DrawResultRepository extends JpaRepository<DrawResult, Long> {
    Page<DrawResult> findAllByOrderByDrawDateDesc(Pageable pageable);

    List<DrawResult> findAllByOrderByDrawDateDesc();
}
