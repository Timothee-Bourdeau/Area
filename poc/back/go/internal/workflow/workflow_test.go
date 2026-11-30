package workflow

import (
	"context"
	"errors"
	"testing"
)

func TestRunContextReadsPublishedValuesByPath(t *testing.T) {
	rc := NewRunContext("run-1", map[string]any{"amount": 10.0})
	rc.Publish("audit", map[string]any{"audit_event_id": int64(7)})
	if v, err := rc.Get("trigger.amount"); err != nil || v != 10.0 {
		t.Fatalf("trigger.amount = %v, %v", v, err)
	}
	if v, err := rc.Get("audit.audit_event_id"); err != nil || v != int64(7) {
		t.Fatalf("audit.audit_event_id = %v, %v", v, err)
	}
}

func TestRunContextFailsOnMissingKey(t *testing.T) {
	rc := NewRunContext("run-1", map[string]any{"amount": 10.0})
	for name, path := range map[string]string{
		"unknown key":  "trigger.nope",
		"unknown node": "audit.id",
		"no dot":       "trigger",
	} {
		t.Run(name, func(t *testing.T) {
			if v, err := rc.Get(path); err == nil {
				t.Fatalf("expected an error, got %v", v)
			}
		})
	}
}

func TestPanicInNodeBecomesFailure(t *testing.T) {
	wf := &Order{Audit: ReactionFunc(func(context.Context, *RunContext) (map[string]any, error) {
		panic("boom")
	})}
	_, err := wf.Run(context.Background(), map[string]any{"amount": 5.0})
	var failed *FailedError
	if !errors.As(err, &failed) || failed.FailedNode != "audit" {
		t.Fatalf("expected a failure at audit, got %v", err)
	}
	if len(failed.Nodes) != 2 || failed.Nodes[1].Status != "failed" {
		t.Fatalf("nodes = %+v", failed.Nodes)
	}
}
