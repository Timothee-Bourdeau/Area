import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { DatabaseSync, StatementSync } from 'node:sqlite';
import { POC_CONFIG, PocConfig } from '../config';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  event TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  payload TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`;

export interface AuditRow {
  runId: string;
  orderId: string;
  event: string;
  amount: number;
  payload: string;
}

/**
 * SQLite through the `node:sqlite` module bundled with Node. The driver is
 * synchronous: a query blocks the event loop for its duration.
 *
 * Journal: WAL with synchronous=NORMAL. busy_timeout is 10 s. A single Node
 * process is the only writer, so the timeout is a safety net, not the mechanism
 * that avoids "database is locked".
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly db: DatabaseSync;
  private readonly insertAudit: StatementSync;

  constructor(@Inject(POC_CONFIG) config: PocConfig) {
    this.db = new DatabaseSync(config.dbPath);
    this.db.exec('PRAGMA busy_timeout = 10000');
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA synchronous = NORMAL');
    this.db.exec(SCHEMA);
    // Bound parameters only: no value is ever concatenated into SQL.
    this.insertAudit = this.db.prepare(
      'INSERT INTO audit_events (run_id, order_id, event, amount, payload) VALUES (?, ?, ?, ?, ?)',
    );
  }

  addAuditEvent(row: AuditRow): number {
    const result = this.insertAudit.run(
      row.runId,
      row.orderId,
      row.event,
      row.amount,
      row.payload,
    );
    return Number(result.lastInsertRowid);
  }

  /** Read helper used by the tests. */
  all<T = Record<string, unknown>>(sql: string, ...params: (string | number)[]): T[] {
    return this.db.prepare(sql).all(...params) as T[];
  }

  onModuleDestroy(): void {
    if (this.db.isOpen) this.db.close();
  }
}
