package cz.allwyn.dashboard.service;

import cz.allwyn.dashboard.dto.ApiModels.NumberFrequency;
import cz.allwyn.dashboard.dto.ApiModels.StatsResponse;
import cz.allwyn.dashboard.persistence.DrawResult;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class StatisticsService {
    private final DrawQueryService drawQueryService;

    public StatisticsService(DrawQueryService drawQueryService) {
        this.drawQueryService = drawQueryService;
    }

    public StatsResponse statistics(int window) {
        if (window < 0 || window == 1 || window > 10000) {
            throw new IllegalArgumentException("Období musí být 0 (všechna losování) nebo 2 až 10 000.");
        }
        List<DrawResult> allDraws = drawQueryService.allResults();
        List<DrawResult> selected = window == 0
                ? allDraws
                : allDraws.stream().limit(window).toList();
        return new StatsResponse(
                selected.size(),
                window,
                frequencies(selected, true),
                frequencies(selected, false));
    }

    private List<NumberFrequency> frequencies(List<DrawResult> draws, boolean main) {
        int maxNumber = main ? 50 : 12;
        Map<Integer, Integer> counts = new TreeMap<>();
        for (int number = 1; number <= maxNumber; number++) {
            counts.put(number, 0);
        }
        for (DrawResult draw : draws) {
            String values = main ? draw.getMainNumbers() : draw.getEuroNumbers();
            for (String value : values.split(",")) {
                int number = Integer.parseInt(value);
                counts.computeIfPresent(number, (ignored, count) -> count + 1);
            }
        }

        return counts.entrySet().stream()
                .map(entry -> new NumberFrequency(entry.getKey(), entry.getValue()))
                .sorted(Comparator.comparingInt(NumberFrequency::count)
                        .reversed()
                        .thenComparingInt(NumberFrequency::number))
                .collect(Collectors.toCollection(ArrayList::new));
    }
}
