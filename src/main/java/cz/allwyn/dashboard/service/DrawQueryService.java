package cz.allwyn.dashboard.service;

import cz.allwyn.dashboard.dto.ApiModels.DrawPage;
import cz.allwyn.dashboard.dto.ApiModels.DrawResponse;
import cz.allwyn.dashboard.dto.ApiModels.PrizeTier;
import cz.allwyn.dashboard.persistence.DrawResult;
import cz.allwyn.dashboard.persistence.DrawResultRepository;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

@Service
public class DrawQueryService {
    private static final List<String> TIER_LABELS = List.of("5 + 2", "5 + 1", "5 + 0");
    private final DrawResultRepository repository;

    public DrawQueryService(DrawResultRepository repository) {
        this.repository = repository;
    }

    public DrawPage page(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Neplatná stránka výsledků.");
        }
        Page<DrawResult> results = repository.findAllByOrderByDrawDateDesc(PageRequest.of(page, size));
        return new DrawPage(
                results.getContent().stream().map(this::toResponse).toList(),
                results.getNumber(),
                results.getSize(),
                results.getTotalElements(),
                results.hasNext());
    }

    public Optional<DrawResponse> latest() {
        return repository.findAllByOrderByDrawDateDesc(PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(this::toResponse);
    }

    public List<DrawResult> allResults() {
        return repository.findAllByOrderByDrawDateDesc();
    }

    public DrawResponse toResponse(DrawResult result) {
        List<PrizeTier> tiers = List.of(
                new PrizeTier(TIER_LABELS.get(0), result.getFirstTierCzechWinners(), result.getFirstTierCountries()),
                new PrizeTier(TIER_LABELS.get(1), result.getSecondTierCzechWinners(), result.getSecondTierCountries()),
                new PrizeTier(TIER_LABELS.get(2), result.getThirdTierCzechWinners(), result.getThirdTierCountries()));
        return new DrawResponse(
                result.getId(),
                result.getDrawDate(),
                result.getName(),
                parseNumbers(result.getMainNumbers()),
                parseNumbers(result.getEuroNumbers()),
                tiers);
    }

    private List<Integer> parseNumbers(String numbers) {
        return Arrays.stream(numbers.split(","))
                .map(Integer::parseInt)
                .toList();
    }
}
