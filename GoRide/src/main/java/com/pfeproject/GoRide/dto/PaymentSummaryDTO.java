package com.pfeproject.GoRide.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentSummaryDTO {
    private Double totalSpent;
    private Double blockedDeposits;
    private Double refunds;
    private Integer monthlyTransactionsCount;
    private Double gorideBalance;
    private ActiveDepositDTO activeDeposit;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ActiveDepositDTO {
        private String vehicleName;
        private Double amount;
        private String status;
        private String releaseDate;
    }
}
