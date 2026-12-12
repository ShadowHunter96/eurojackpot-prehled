package cz.allwyn.dashboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import cz.allwyn.dashboard.dto.ApiModels.CombinationRequest;
import cz.allwyn.dashboard.dto.ApiModels.DrawResponse;
import cz.allwyn.dashboard.persistence.DrawResult;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class CombinationServiceTest {
    @Test
    void detectsAnExactMatchWithoutDependingOnInputOrder() {
        DrawQueryService queryService = mock(DrawQueryService.class);
        DrawResult previousDraw = new DrawResult(
                2026505L,
                LocalDate.of(2026, 12, 11),
                "Tah",
                "1,21,22,27,43",
                "1,2",
                0,
                0,
                0,
                "",
                "",
                "");
        DrawResponse expectedResponse = new DrawResponse(
                previousDraw.getId(),
                previousDraw.getDrawDate(),
                previousDraw.getName(),
                List.of(1, 21, 22, 27, 43),
                List.of(1, 2),
                List.of());
        when(queryService.allResults()).thenReturn(List.of(previousDraw));
        when(queryService.toResponse(previousDraw)).thenReturn(expectedResponse);

        var result = new CombinationService(queryService).check(
                new CombinationRequest(List.of(43, 22, 1, 27, 21), List.of(2, 1)));

        assertThat(result.checkedDraws()).isEqualTo(1);
        assertThat(result.exactMatches()).hasSize(1);
        assertThat(result.exactMatches().getFirst().id()).isEqualTo(2026505L);
    }

    @Test
    void rejectsDuplicateNumbers() {
        DrawQueryService queryService = mock(DrawQueryService.class);

        assertThatThrownBy(() -> new CombinationService(queryService).check(
                new CombinationRequest(List.of(1, 1, 3, 4, 5), List.of(1, 2))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("jedinečné");
    }
}
