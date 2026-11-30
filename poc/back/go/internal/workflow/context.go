// Package workflow is the small engine of the PoC: a run context shared by
// nodes, a Reaction interface and a fixed order workflow.
package workflow

import (
	"fmt"
	"strings"
)

// RunContext holds the data shared between the nodes of one run. Each node
// publishes values under its own id; later nodes read them with a key path such
// as "trigger.amount". A missing key is an error, never a default value.
type RunContext struct {
	RunID   string
	outputs map[string]map[string]any
}

// NewRunContext creates a context whose "trigger" node holds the given data.
func NewRunContext(runID string, trigger map[string]any) *RunContext {
	return &RunContext{
		RunID:   runID,
		outputs: map[string]map[string]any{"trigger": trigger},
	}
}

// Publish stores the values of a node under its id.
func (c *RunContext) Publish(nodeID string, values map[string]any) {
	c.outputs[nodeID] = values
}

// Get reads a published value by key path ("node.key").
func (c *RunContext) Get(path string) (any, error) {
	node, key, ok := strings.Cut(path, ".")
	if !ok {
		return nil, fmt.Errorf("unknown key path [%s]", path)
	}
	values, ok := c.outputs[node]
	if !ok {
		return nil, fmt.Errorf("unknown key path [%s]", path)
	}
	value, ok := values[key]
	if !ok {
		return nil, fmt.Errorf("unknown key path [%s]", path)
	}
	return value, nil
}

// GetString reads a value that must be a string.
func (c *RunContext) GetString(path string) (string, error) {
	v, err := c.Get(path)
	if err != nil {
		return "", err
	}
	s, ok := v.(string)
	if !ok {
		return "", fmt.Errorf("key path [%s] is not a string", path)
	}
	return s, nil
}

// GetFloat reads a value that must be a float64.
func (c *RunContext) GetFloat(path string) (float64, error) {
	v, err := c.Get(path)
	if err != nil {
		return 0, err
	}
	f, ok := v.(float64)
	if !ok {
		return 0, fmt.Errorf("key path [%s] is not a number", path)
	}
	return f, nil
}
