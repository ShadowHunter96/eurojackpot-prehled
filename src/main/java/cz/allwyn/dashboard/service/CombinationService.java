package cz.allwyn.dashboard.service;

import cz.allwyn.dashboard.dto.ApiModels.CombinationRequest;
import cz.allwyn.dashboard.dto.ApiModels.CombinationResponse;
import cz.allwyn.dashboard.persistence.DrawResult;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class CombinationService {
    private final DrawQueryService drawQueryService;

    public CombinationService(DrawQueryService drawQueryService) {
        this.drawQueryService = drawQueryService;
    }

    public CombinationResponse check(CombinationRequest request) {
        requireUnique(request.mainNumbers(), "hlavní čísla");
        requireUnique(request.euroNumbers(), "Euro čísla");
        List<DrawResult> allDraws = drawQueryService.allResults();
        Set<Integer> main = Set.copyOf(request.mainNumbers());
        Set<Integer> euro = Set.copyOf(request.euroNumbers());
        List<DrawResult> matches = allDraws.stream()
                .filter(draw -> Set.copyOf(parseNumbers(draw.getMainNumbers())).equals(main))
                .filter(draw -> Set.copyOf(parseNumbers(draw.getEuroNumbers())).equals(euro))
                .toList();
        return new CombinationResponse(
                allDraws.size(),
                matches.stream().map(drawQueryService::toResponse).toList());
    }

    private void requireUnique(List<Integer> numbers, String label) {
        if (new HashSet<>(numbers).size() != numbers.size()) {
            throw new IllegalArgumentException("Každé " + label + " musí být jedinečné.");
        }
    }

    private List<Integer> parseNumbers(String values) {
        return List.of(values.split(",")).stream()
                .map(Integer::parseInt)
                .collect(Collectors.toList());
    }
}
