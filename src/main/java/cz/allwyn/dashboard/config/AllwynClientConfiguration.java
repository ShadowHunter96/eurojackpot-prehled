package cz.allwyn.dashboard.config;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class AllwynClientConfiguration {
    @Bean
    RestClient allwynRestClient(
            RestClient.Builder builder,
            @Value("${allwyn.api.base-url}") String baseUrl) {
        JdkClientHttpRequestFactory requestFactory =
                new JdkClientHttpRequestFactory(java.net.http.HttpClient.newBuilder()
                        .connectTimeout(Duration.ofSeconds(10))
                        .build());
        requestFactory.setReadTimeout(Duration.ofSeconds(20));
        return builder
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .defaultHeader("User-Agent", "EurojackpotDashboard/1.0")
                .build();
    }
}
