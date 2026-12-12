package cz.allwyn.dashboard.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "draw_results")
public class DrawResult {
    @Id
    private Long id;

    @Column(nullable = false)
    private LocalDate drawDate;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 128)
    private String mainNumbers;

    @Column(nullable = false, length = 64)
    private String euroNumbers;

    private Integer firstTierCzechWinners;
    private Integer secondTierCzechWinners;
    private Integer thirdTierCzechWinners;

    @Column(length = 1000)
    private String firstTierCountries;

    @Column(length = 1000)
    private String secondTierCountries;

    @Column(length = 1000)
    private String thirdTierCountries;

    protected DrawResult() {
    }

    public DrawResult(
            Long id,
            LocalDate drawDate,
            String name,
            String mainNumbers,
            String euroNumbers,
            Integer firstTierCzechWinners,
            Integer secondTierCzechWinners,
            Integer thirdTierCzechWinners,
            String firstTierCountries,
            String secondTierCountries,
            String thirdTierCountries) {
        this.id = id;
        this.drawDate = drawDate;
        this.name = name;
        this.mainNumbers = mainNumbers;
        this.euroNumbers = euroNumbers;
        this.firstTierCzechWinners = firstTierCzechWinners;
        this.secondTierCzechWinners = secondTierCzechWinners;
        this.thirdTierCzechWinners = thirdTierCzechWinners;
        this.firstTierCountries = firstTierCountries;
        this.secondTierCountries = secondTierCountries;
        this.thirdTierCountries = thirdTierCountries;
    }

    public Long getId() {
        return id;
    }

    public LocalDate getDrawDate() {
        return drawDate;
    }

    public String getName() {
        return name;
    }

    public String getMainNumbers() {
        return mainNumbers;
    }

    public String getEuroNumbers() {
        return euroNumbers;
    }

    public Integer getFirstTierCzechWinners() {
        return firstTierCzechWinners;
    }

    public Integer getSecondTierCzechWinners() {
        return secondTierCzechWinners;
    }

    public Integer getThirdTierCzechWinners() {
        return thirdTierCzechWinners;
    }

    public String getFirstTierCountries() {
        return firstTierCountries;
    }

    public String getSecondTierCountries() {
        return secondTierCountries;
    }

    public String getThirdTierCountries() {
        return thirdTierCountries;
    }
}
