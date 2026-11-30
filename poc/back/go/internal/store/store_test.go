package store

import (
	"path/filepath"
	"testing"
)

// The pool must stay at one connection: see the comment in Open.
func TestOpenUsesASingleConnection(t *testing.T) {
	s, err := Open(filepath.Join(t.TempDir(), "poc.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()

	if got := s.DB().Stats().MaxOpenConnections; got != 1 {
		t.Fatalf("MaxOpenConnections = %d, want 1", got)
	}
}
