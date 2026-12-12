package cz.allwyn.dashboard.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class ApiModels {
    private ApiModels() {
    }

    public record PrizeTier(String label, Integer czechWinners, String internationalWinners) {
    }

    public record DrawResponse(
            long id,
            LocalDate drawDate,
            String name,
            List<Integer> mainNumbers,
            List<Integer> euroNumbers,
            List<PrizeTier> topTiers) {
    }

    public record DrawPage(
            List<DrawResponse> items,
            int page,
            int size,
            long total,
            boolean hasNext) {
    }

    public record NumberFrequency(int number, int count) {
    }

    public record StatsResponse(
            int drawsAnalyzed,
            int requestedWindow,
            List<NumberFrequency> mainNumbers,
            List<NumberFrequency> euroNumbers) {
    }

    public record CombinationRequest(
            @NotNull @Size(min = 5, max = 5) List<@NotNull @Min(1) @Max(50) Integer> mainNumbers,
            @NotNull @Size(min = 2, max = 2) List<@NotNull @Min(1) @Max(12) Integer> euroNumbers) {
    }

    public record CombinationResponse(
            int checkedDraws,
            List<DrawResponse> exactMatches) {
    }

    public record SyncResponse(
            int availableDraws,
            int insertedDraws,
            LocalDate latestDraw,
            Instant syncedAt) {
    }

    public record ApiError(String message) {
    }
}
