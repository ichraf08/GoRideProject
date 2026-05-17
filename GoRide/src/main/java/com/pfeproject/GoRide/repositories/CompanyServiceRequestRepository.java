package com.pfeproject.GoRide.repositories;

import com.pfeproject.GoRide.entities.CompanyServiceRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CompanyServiceRequestRepository extends JpaRepository<CompanyServiceRequest, Long> {
    List<CompanyServiceRequest> findByCompanyIdOrderByCreatedAtDesc(Long companyId);
    List<CompanyServiceRequest> findByCompanyIdAndStatusOrderByCreatedAtDesc(Long companyId, String status);
}
