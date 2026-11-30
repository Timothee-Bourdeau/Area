package workflow

import (
	"context"
	"crypto/rand"
	"fmt"
	"log/slog"
)

// Reaction is a node that does work and returns the values it publishes.
type Reaction interface {
	Handle(ctx context.Context, rc *RunContext) (map[string]any, error)
}

// ReactionFunc adapts a function to the Reaction interface.
type ReactionFunc func(ctx context.Context, rc *RunContext) (map[string]any, error)

// Handle calls f.
func (f ReactionFunc) Handle(ctx context.Context, rc *RunContext) (map[string]any, error) {
	return f(ctx, rc)
}

// Node is the status of one node in a run.
type Node struct {
	ID     string `json:"id"`
	Status string `json:"status"`
}

// Result is the outcome of a completed run.
type Result struct {
	RunID  string `json:"run_id"`
	Status string `json:"status"`
	Nodes  []Node `json:"nodes"`
}

// FailedError means a node crashed. The run stopped there and later nodes did
// not run. The cause is for logs only and must never reach a client.
type FailedError struct {
	RunID      string
	FailedNode string
	Nodes      []Node
	Cause      error
}

func (e *FailedError) Error() string {
	return fmt.Sprintf("workflow run [%s] failed at node [%s]", e.RunID, e.FailedNode)
}

// Unwrap exposes the cause to errors.Is and errors.As.
func (e *FailedError) Unwrap() error { return e.Cause }

// Order is the fixed workflow of the PoC: trigger -> audit. A node that fails
// stops the run.
type Order struct {
	Audit Reaction
}

// Run executes the workflow for the trigger data. It returns a *FailedError
// when a node crashes.
func (w *Order) Run(ctx context.Context, trigger map[string]any) (*Result, error) {
	rc := NewRunContext(newUUID(), trigger)
	nodes := []Node{{ID: "trigger", Status: "ok"}}
	if _, err := runNode(ctx, w.Audit, rc); err != nil {
		nodes = append(nodes, Node{ID: "audit", Status: "failed"})
		slog.Error("workflow node failed", "run_id", rc.RunID, "node", "audit", "error", err)
		return nil, &FailedError{RunID: rc.RunID, FailedNode: "audit", Nodes: nodes, Cause: err}
	}
	nodes = append(nodes, Node{ID: "audit", Status: "ok"})
	return &Result{RunID: rc.RunID, Status: "completed", Nodes: nodes}, nil
}

// runNode calls a reaction and turns a panic into an error.
func runNode(ctx context.Context, r Reaction, rc *RunContext) (values map[string]any, err error) {
	defer func() {
		if p := recover(); p != nil {
			err = fmt.Errorf("panic: %v", p)
		}
	}()
	return r.Handle(ctx, rc)
}

// newUUID returns a random (version 4) UUID.
func newUUID() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err) // crypto/rand does not fail on supported platforms
	}
	b[6] = b[6]&0x0f | 0x40
	b[8] = b[8]&0x3f | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}
