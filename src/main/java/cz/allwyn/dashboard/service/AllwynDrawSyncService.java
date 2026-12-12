package cz.allwyn.dashboard.service;

import com.fasterxml.jackson.databind.JsonNode;
import cz.allwyn.dashboard.dto.ApiModels.SyncResponse;
import cz.allwyn.dashboard.persistence.DrawResult;
import cz.allwyn.dashboard.persistence.DrawResultRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class AllwynDrawSyncService {
    private static final List<String> TOP_TIER_LABELS = List.of("5 + 2", "5 + 1", "5 + 0");

    private final RestClient allwynClient;
    private final DrawResultRepository repository;

    public AllwynDrawSyncService(
            RestClient allwynClient,
            DrawResultRepository repository) {
        this.allwynClient = allwynClient;
        this.repository = repository;
    }

    public SyncResponse sync() {
        try {
            List<JsonNode> drawRefs = allwynClient.get()
                    .uri("/past-draws/eurojackpot")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {
                    });
            if (drawRefs == null || drawRefs.isEmpty()) {
                throw new AllwynSyncException("Allwyn nevrátil žádná losování.", null);
            }

            int inserted = 0;
            LocalDate latestDraw = null;
            for (JsonNode drawRef : drawRefs) {
                long drawId = drawRef.path("id").asLong();
                if (drawId == 0) {
                    throw new AllwynSyncException("Allwyn vrátil losování bez platného ID.", null);
                }
                LocalDate drawDate = LocalDate.parse(drawRef.path("date").asText());
                if (latestDraw == null || drawDate.isAfter(latestDraw)) {
                    latestDraw = drawDate;
                }
                if (repository.existsById(drawId)) {
                    continue;
                }

                JsonNode details = allwynClient.get()
                        .uri("/draws/universal/v2/eurojackpot/{drawId}", drawId)
                        .retrieve()
                        .body(JsonNode.class);
                if (details == null) {
                    throw new AllwynSyncException("Allwyn nevrátil detail losování " + drawId + ".", null);
                }
                repository.save(toEntity(drawRef, details, drawId, drawDate));
                inserted++;
            }

            return new SyncResponse(drawRefs.size(), inserted, latestDraw, Instant.now());
        } catch (AllwynSyncException exception) {
            throw exception;
        } catch (RestClientException | IllegalArgumentException exception) {
            throw new AllwynSyncException("Nepodařilo se načíst výsledky z Allwynu. Zkus to prosím později.", exception);
        }
    }

    private DrawResult toEntity(JsonNode drawRef, JsonNode details, long drawId, LocalDate drawDate) {
        JsonNode drawingDrums = details.path("numbers")
                .path("mainGameNumbers")
                .path(0)
                .path("drawingDrums");
        List<Integer> mainNumbers = sortedNumbers(drawingDrums.path(0));
        List<Integer> euroNumbers = sortedNumbers(drawingDrums.path(1));
        if (mainNumbers.size() != 5 || euroNumbers.size() != 2) {
            throw new AllwynSyncException("Allwyn vrátil neúplná čísla losování " + drawId + ".", null);
        }

        JsonNode localWinnings = details.path("mainGameWinnings").path(0);
        JsonNode internationalWinners = details.path("winsByCountry");
        List<Integer> czechWinners = new ArrayList<>(3);
        List<String> countries = new ArrayList<>(3);
        for (int tier = 0; tier < TOP_TIER_LABELS.size(); tier++) {
            JsonNode winnings = localWinnings.path(tier);
            czechWinners.add(winnings.isMissingNode() ? null : winnings.path("wins").asInt());
            countries.add(internationalWinners.path(tier).asText(""));
        }

        return new DrawResult(
                drawId,
                drawDate,
                drawRef.path("name").asText(drawDate.toString()),
                joinNumbers(mainNumbers),
                joinNumbers(euroNumbers),
                czechWinners.get(0),
                czechWinners.get(1),
                czechWinners.get(2),
                countries.get(0),
                countries.get(1),
                countries.get(2));
    }

    private List<Integer> sortedNumbers(JsonNode node) {
        List<Integer> numbers = new ArrayList<>();
        node.forEach(value -> {
            if (value.canConvertToInt()) {
                numbers.add(value.asInt());
            }
        });
        numbers.sort(Comparator.naturalOrder());
        return numbers;
    }

    private String joinNumbers(List<Integer> numbers) {
        return numbers.stream().map(String::valueOf).collect(Collectors.joining(","));
    }
}
