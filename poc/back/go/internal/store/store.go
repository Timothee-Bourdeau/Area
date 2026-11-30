// Package store is the SQLite persistence of the PoC (audit_events).
package store

import (
	"context"
	"database/sql"
	"fmt"
	"net/url"

	"area/poc/go/internal/workflow"

	_ "modernc.org/sqlite" // pure Go driver, registers "sqlite"
)

const schema = `
CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  event TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  payload TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);`

// Store writes audit events to one SQLite file.
type Store struct{ db *sql.DB }

// Open opens (and creates, then migrates) the SQLite file at path.
//
// Pragmas: WAL lets readers and the single writer coexist; busy_timeout of
// 10 s makes a writer wait for the lock instead of failing with "database is
// locked"; synchronous=NORMAL is the usual pairing with WAL.
func Open(path string) (*Store, error) {
	q := url.Values{}
	q.Add("_pragma", "busy_timeout(10000)")
	q.Add("_pragma", "journal_mode(WAL)")
	q.Add("_pragma", "synchronous(NORMAL)")
	db, err := sql.Open("sqlite", "file:"+path+"?"+q.Encode())
	if err != nil {
		return nil, err
	}
	// SQLite accepts one writer at a time. With the default unlimited pool,
	// concurrent requests each open a connection and fight for the write lock:
	// busy_timeout makes them retry with growing sleeps, which gave a p99 of
	// 550 ms and peaks near 3 s at 100 VUs. One connection makes requests queue
	// in order instead (p99 71 ms, 1.7x the throughput). Java does the same
	// (HikariCP pool of 1) and NestJS is single-threaded.
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(schema); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("migrate: %w", err)
	}
	return &Store{db: db}, nil
}

// DB exposes the handle for tests and health checks.
func (s *Store) DB() *sql.DB { return s.db }

// Close closes the database.
func (s *Store) Close() error { return s.db.Close() }

// InsertAuditEvent inserts one audit row using bound parameters.
func (s *Store) InsertAuditEvent(ctx context.Context, e workflow.AuditEvent) (int64, error) {
	res, err := s.db.ExecContext(ctx,
		`INSERT INTO audit_events (run_id, order_id, event, amount, payload) VALUES (?, ?, ?, ?, ?)`,
		e.RunID, e.OrderID, "order.received", e.Amount, e.Payload)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}
