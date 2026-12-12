package cz.allwyn.dashboard.api;

import cz.allwyn.dashboard.dto.ApiModels.CombinationRequest;
import cz.allwyn.dashboard.dto.ApiModels.CombinationResponse;
import cz.allwyn.dashboard.dto.ApiModels.DrawPage;
import cz.allwyn.dashboard.dto.ApiModels.DrawResponse;
import cz.allwyn.dashboard.dto.ApiModels.StatsResponse;
import cz.allwyn.dashboard.dto.ApiModels.SyncResponse;
import cz.allwyn.dashboard.service.AllwynDrawSyncService;
import cz.allwyn.dashboard.service.CombinationService;
import cz.allwyn.dashboard.service.DrawQueryService;
import cz.allwyn.dashboard.service.StatisticsService;
import jakarta.validation.Valid;
import java.util.Optional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final DrawQueryService drawQueryService;
    private final StatisticsService statisticsService;
    private final CombinationService combinationService;
    private final AllwynDrawSyncService syncService;

    public ApiController(
            DrawQueryService drawQueryService,
            StatisticsService statisticsService,
            CombinationService combinationService,
            AllwynDrawSyncService syncService) {
        this.drawQueryService = drawQueryService;
        this.statisticsService = statisticsService;
        this.combinationService = combinationService;
        this.syncService = syncService;
    }

    @GetMapping("/draws")
    public DrawPage draws(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        return drawQueryService.page(page, size);
    }

    @GetMapping("/draws/latest")
    public Optional<DrawResponse> latest() {
        return drawQueryService.latest();
    }

    @GetMapping("/stats")
    public StatsResponse statistics(@RequestParam(defaultValue = "0") int window) {
        return statisticsService.statistics(window);
    }

    @PostMapping("/combinations/check")
    public CombinationResponse check(@Valid @RequestBody CombinationRequest request) {
        return combinationService.check(request);
    }

    @PostMapping("/draws/sync")
    public SyncResponse sync() {
        return syncService.sync();
    }
}
