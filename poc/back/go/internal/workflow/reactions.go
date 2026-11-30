package workflow

import (
	"context"
	"encoding/json"
)

// AuditEvent is the row written by the audit reaction.
type AuditEvent struct {
	RunID   string
	OrderID string
	Amount  float64
	Payload string // JSON
}

// AuditWriter persists audit events.
type AuditWriter interface {
	InsertAuditEvent(ctx context.Context, e AuditEvent) (int64, error)
}

// WriteAuditEvent is the audit reaction: it writes one audit row.
type WriteAuditEvent struct{ Store AuditWriter }

// Handle reads the trigger values by key path and inserts the audit row.
func (w WriteAuditEvent) Handle(ctx context.Context, rc *RunContext) (map[string]any, error) {
	orderID, err := rc.GetString("trigger.order_id")
	if err != nil {
		return nil, err
	}
	amount, err := rc.GetFloat("trigger.amount")
	if err != nil {
		return nil, err
	}
	currency, err := rc.Get("trigger.currency")
	if err != nil {
		return nil, err
	}
	customer, err := rc.Get("trigger.customer")
	if err != nil {
		return nil, err
	}
	payload, err := json.Marshal(map[string]any{"currency": currency, "customer": customer})
	if err != nil {
		return nil, err
	}
	id, err := w.Store.InsertAuditEvent(ctx, AuditEvent{
		RunID: rc.RunID, OrderID: orderID, Amount: amount, Payload: string(payload),
	})
	if err != nil {
		return nil, err
	}
	return map[string]any{"audit_event_id": id}, nil
}
