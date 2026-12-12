package cz.allwyn.dashboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import cz.allwyn.dashboard.dto.ApiModels.NumberFrequency;
import cz.allwyn.dashboard.dto.ApiModels.StatsResponse;
import cz.allwyn.dashboard.persistence.DrawResult;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class StatisticsServiceTest {
    @Test
    void countsNumbersFromRequestedMostRecentWindow() {
        DrawQueryService queryService = org.mockito.Mockito.mock(DrawQueryService.class);
        DrawResult newer = draw(2L, "1,3,5,7,9", "2,3");
        DrawResult older = draw(1L, "1,2,3,4,5", "1,2");
        when(queryService.allResults()).thenReturn(List.of(newer, older));

        StatsResponse stats = new StatisticsService(queryService).statistics(2);

        assertThat(stats.drawsAnalyzed()).isEqualTo(2);
        assertThat(stats.mainNumbers()).contains(new NumberFrequency(1, 2));
        assertThat(stats.euroNumbers()).contains(new NumberFrequency(2, 2));
        assertThat(stats.mainNumbers()).hasSize(50);
        assertThat(stats.euroNumbers()).hasSize(12);
    }

    private DrawResult draw(long id, String mainNumbers, String euroNumbers) {
        return new DrawResult(
                id,
                LocalDate.of(2026, 12, 1),
                "Tah",
                mainNumbers,
                euroNumbers,
                0,
                0,
                0,
                "",
                "",
                "");
    }
}
