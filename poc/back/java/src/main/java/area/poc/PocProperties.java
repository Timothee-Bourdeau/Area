package area.poc;

import java.math.BigDecimal;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * PoC settings. They come from the environment (see application.properties):
 * DB_PATH, POC_MAX_AMOUNT, POC_MAX_BODY_BYTES, POC_BUSY_TIMEOUT_MS.
 */
@ConfigurationProperties(prefix = "poc")
public record PocProperties(
        String dbPath,
        BigDecimal maxAmount,
        long maxBodyBytes,
        int busyTimeoutMs) {
}
