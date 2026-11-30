package area.poc;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * SQLite setup.
 *
 * SQLite accepts one writer at a time. The pool therefore holds a single connection: requests
 * queue in the pool (up to 60 s) instead of fighting for the file lock, so "database is locked"
 * cannot happen. busy_timeout stays generous as a second line of defense (another process on
 * the same file). The journal is WAL: commits append to the log, readers never block the writer.
 */
@Configuration
public class DatabaseConfig {

    static final String CREATE_AUDIT = """
            CREATE TABLE IF NOT EXISTS audit_events (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              run_id TEXT NOT NULL,
              order_id TEXT NOT NULL,
              event TEXT NOT NULL,
              amount NUMERIC NOT NULL,
              payload TEXT,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )""";

    @Bean(destroyMethod = "close")
    public DataSource dataSource(PocProperties properties) throws IOException {
        Path file = Path.of(properties.dbPath()).toAbsolutePath();
        Path parent = file.getParent();
        if (parent != null) {
            Files.createDirectories(parent);
        }
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl("jdbc:sqlite:" + file
                + "?journal_mode=WAL&synchronous=NORMAL&busy_timeout=" + properties.busyTimeoutMs());
        config.setMaximumPoolSize(1);
        config.setMinimumIdle(1);
        config.setConnectionTimeout(60_000);
        config.setPoolName("sqlite");
        return new HikariDataSource(config);
    }

    @Bean
    public JdbcTemplate jdbcTemplate(DataSource dataSource) {
        JdbcTemplate template = new JdbcTemplate(dataSource);
        template.execute(CREATE_AUDIT);
        return template;
    }
}
