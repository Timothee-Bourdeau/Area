package httpapi_test

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"area/poc/go/internal/httpapi"
	"area/poc/go/internal/store"
	"area/poc/go/internal/workflow"
)

const maxBody = 1_048_576

func TestMain(m *testing.M) {
	gin.SetMode(gin.TestMode)
	os.Exit(m.Run())
}

type env struct {
	srv *httptest.Server
	db  *sql.DB
}

// newEnv starts the API on a fresh temporary SQLite file. Wrap lets a test
// replace the audit reaction.
func newEnv(t *testing.T, wrap func(wf *workflow.Order)) *env {
	t.Helper()
	st, err := store.Open(filepath.Join(t.TempDir(), "poc.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = st.Close() })
	wf := &workflow.Order{
		Audit: workflow.WriteAuditEvent{Store: st},
	}
	if wrap != nil {
		wrap(wf)
	}
	srv := httptest.NewServer(httpapi.New(wf, httpapi.Options{MaxAmount: 1_000_000, MaxBodyBytes: maxBody}))
	t.Cleanup(srv.Close)
	return &env{srv: srv, db: st.DB()}
}

func (e *env) count(t *testing.T) int {
	t.Helper()
	var n int
	if err := e.db.QueryRow("SELECT COUNT(*) FROM audit_events").Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func (e *env) post(t *testing.T, body string) (int, map[string]any, string) {
	t.Helper()
	resp, err := http.Post(e.srv.URL+"/api/poc/orders", "application/json", strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	return readResponse(t, resp)
}

func readResponse(t *testing.T, resp *http.Response) (int, map[string]any, string) {
	t.Helper()
	defer resp.Body.Close()
	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatal(err)
	}
	var out map[string]any
	if err := json.Unmarshal(raw, &out); err != nil {
		t.Fatalf("response is not JSON: %q", raw)
	}
	return resp.StatusCode, out, string(raw)
}

func orderJSON(t *testing.T, overrides map[string]any) string {
	t.Helper()
	m := map[string]any{"order_id": "ORD-1", "amount": 50.0}
	for k, v := range overrides {
		if v == missing {
			delete(m, k)
		} else {
			m[k] = v
		}
	}
	b, err := json.Marshal(m)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

type missingMarker struct{}

var missing = missingMarker{}

func errorsOf(body map[string]any) map[string]any {
	e, _ := body["errors"].(map[string]any)
	return e
}

func TestUp(t *testing.T) {
	e := newEnv(t, nil)
	resp, err := http.Get(e.srv.URL + "/up")
	if err != nil || resp.StatusCode != 200 {
		t.Fatalf("GET /up: %v %v", resp, err)
	}
	resp.Body.Close()
}

func TestUnknownRouteReturnsJSON404(t *testing.T) {
	e := newEnv(t, nil)
	resp, err := http.Get(e.srv.URL + "/nope")
	if err != nil {
		t.Fatal(err)
	}
	status, body, _ := readResponse(t, resp)
	if status != 404 || body["message"] == nil {
		t.Fatalf("status %d body %v", status, body)
	}
}

func TestValidOrder(t *testing.T) {
	e := newEnv(t, nil)
	status, body, raw := e.post(t, orderJSON(t, nil))
	if status != 201 || body["status"] != "completed" || body["run_id"] == "" {
		t.Fatalf("status %d body %v", status, body)
	}
	if _, ok := body["branch"]; ok {
		t.Errorf("unexpected branch in %s", raw)
	}
	nodes := body["nodes"].([]any)
	if len(nodes) != 2 {
		t.Fatalf("nodes = %v", nodes)
	}
	for i, id := range []string{"trigger", "audit"} {
		n := nodes[i].(map[string]any)
		if n["id"] != id || n["status"] != "ok" {
			t.Errorf("node %d = %v, want %s ok", i, n, id)
		}
	}
	var runID, orderID, event string
	var amount float64
	if err := e.db.QueryRow("SELECT run_id, order_id, event, amount FROM audit_events").Scan(&runID, &orderID, &event, &amount); err != nil {
		t.Fatal(err)
	}
	if orderID != "ORD-1" || event != "order.received" || amount != 50 || runID != body["run_id"] {
		t.Errorf("audit row = %s %s %s %v", runID, orderID, event, amount)
	}
}

func TestInvalidAmounts(t *testing.T) {
	// Raw JSON literals: exactly what a client could send.
	cases := map[string]string{
		"zero":              `0`,
		"negative":          `-10`,
		"negative float":    `-0.01`,
		"string":            `"abc"`,
		"numeric string":    `"12"`,
		"exponent string":   `"1e3"`,
		"null":              `null`,
		"boolean":           `true`,
		"array":             `[100]`,
		"above the maximum": `1000000.01`,
		"three decimals":    `10.123`,
		"huge number":       `1e30`,
	}
	for name, amount := range cases {
		t.Run(name, func(t *testing.T) {
			e := newEnv(t, nil)
			status, body, _ := e.post(t, `{"order_id":"ORD-1","amount":`+amount+`}`)
			if status != 422 {
				t.Fatalf("status %d body %v", status, body)
			}
			if _, ok := errorsOf(body)["amount"]; !ok {
				t.Errorf("errors.amount missing: %v", body)
			}
			if e.count(t) != 0 {
				t.Error("a rejected request wrote rows")
			}
		})
	}
}

func TestMissingAmount(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, `{"order_id":"ORD-1"}`)
	if _, ok := errorsOf(body)["amount"]; status != 422 || !ok {
		t.Fatalf("status %d body %v", status, body)
	}
}

func TestAcceptedAmounts(t *testing.T) {
	for _, amount := range []string{`0.01`, `49.99`, `1000000`} {
		t.Run(amount, func(t *testing.T) {
			e := newEnv(t, nil)
			status, body, _ := e.post(t, `{"order_id":"ORD-1","amount":`+amount+`}`)
			if status != 201 {
				t.Fatalf("status %d body %v", status, body)
			}
		})
	}
}

func TestInvalidOrderIDs(t *testing.T) {
	cases := map[string]any{
		"missing":   missing,
		"empty":     "",
		"too long":  strings.Repeat("a", 65),
		"spaces":    "ORD 1",
		"sql":       "1'; DROP TABLE audit_events;--",
		"html":      "<script>alert(1)</script>",
		"array":     []string{"x"},
		"null":      nil,
		"number":    12,
		"new line":  "ORD-1\n",
		"non ascii": "ORD-é",
	}
	for name, id := range cases {
		t.Run(name, func(t *testing.T) {
			e := newEnv(t, nil)
			status, body, _ := e.post(t, orderJSON(t, map[string]any{"order_id": id}))
			if _, ok := errorsOf(body)["order_id"]; status != 422 || !ok {
				t.Fatalf("status %d body %v", status, body)
			}
			if e.count(t) != 0 {
				t.Error("a rejected request wrote rows")
			}
		})
	}
}

func TestUnknownCurrency(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, orderJSON(t, map[string]any{"currency": "XXX"}))
	if _, ok := errorsOf(body)["currency"]; status != 422 || !ok {
		t.Fatalf("status %d body %v", status, body)
	}
}

func TestNullCurrencyIsRejected(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, orderJSON(t, map[string]any{"currency": nil}))
	if _, ok := errorsOf(body)["currency"]; status != 422 || !ok {
		t.Fatalf("status %d body %v", status, body)
	}
}

func TestCurrencyDefaultsToEUR(t *testing.T) {
	e := newEnv(t, nil)
	if status, _, _ := e.post(t, orderJSON(t, nil)); status != 201 {
		t.Fatal("expected 201")
	}
	var payload string
	_ = e.db.QueryRow("SELECT payload FROM audit_events").Scan(&payload)
	var p map[string]any
	_ = json.Unmarshal([]byte(payload), &p)
	if p["currency"] != "EUR" || p["customer"] != nil {
		t.Errorf("payload = %s", payload)
	}
}

func TestMalformedJSON(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, `{"order_id": "ORD-1", "amount": `)
	if status != 400 && status != 422 {
		t.Fatalf("status %d", status)
	}
	if body["message"] == nil {
		t.Errorf("no message: %v", body)
	}
	if e.count(t) != 0 {
		t.Error("a malformed body wrote rows")
	}
	// A JSON value that is not an object is also rejected.
	for _, raw := range []string{`[]`, `"x"`, `null`, `12`, ``} {
		if status, _, _ := e.post(t, raw); status != 400 {
			t.Errorf("body %q: status %d", raw, status)
		}
	}
}

func TestHostileTextIsStoredAsPlainData(t *testing.T) {
	e := newEnv(t, nil)
	hostile := "<script>alert(1)</script>'; DROP TABLE audit_events;-- {{ trigger.amount }}"
	status, _, _ := e.post(t, orderJSON(t, map[string]any{"customer": hostile}))
	if status != 201 {
		t.Fatalf("status %d", status)
	}
	var payload string
	if err := e.db.QueryRow("SELECT payload FROM audit_events").Scan(&payload); err != nil {
		t.Fatalf("audit_events is gone or empty: %v", err)
	}
	var raw map[string]any
	_ = json.Unmarshal([]byte(payload), &raw)
	if raw["customer"] != hostile {
		t.Errorf("customer = %v", raw["customer"])
	}
}

func TestUnknownFieldsAreIgnored(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, orderJSON(t, map[string]any{"id": 99, "is_admin": true}))
	if status != 201 {
		t.Fatalf("status %d body %v", status, body)
	}
	var id int
	_ = e.db.QueryRow("SELECT id FROM audit_events").Scan(&id)
	if id == 99 {
		t.Error("the id field was used")
	}
}

func TestBodyTooLargeWithContentLength(t *testing.T) {
	e := newEnv(t, nil)
	body := orderJSON(t, map[string]any{"customer": strings.Repeat("a", 1_048_577)})
	status, resp, _ := e.post(t, body)
	if status != 413 || resp["message"] != "Request body too large." {
		t.Fatalf("status %d body %v", status, resp)
	}
	if e.count(t) != 0 {
		t.Error("a rejected request wrote rows")
	}
}

func TestBodyTooLargeWithoutContentLength(t *testing.T) {
	e := newEnv(t, nil)
	body := orderJSON(t, map[string]any{"customer": strings.Repeat("a", 1_048_577)})
	// An io.Pipe has no known length: the client sends it chunked.
	pr, pw := io.Pipe()
	go func() {
		_, _ = pw.Write([]byte(body))
		_ = pw.Close()
	}()
	req, _ := http.NewRequest(http.MethodPost, e.srv.URL+"/api/poc/orders", pr)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	if req.ContentLength != 0 && req.ContentLength != -1 {
		t.Fatalf("test setup: Content-Length is %d", req.ContentLength)
	}
	status, out, _ := readResponse(t, resp)
	if status != 413 || out["message"] != "Request body too large." {
		t.Fatalf("status %d body %v", status, out)
	}
	if e.count(t) != 0 {
		t.Error("a rejected request wrote rows")
	}
}

func TestBodyJustUnderTheLimitReachesValidation(t *testing.T) {
	e := newEnv(t, nil)
	status, body, _ := e.post(t, orderJSON(t, map[string]any{"customer": strings.Repeat("a", 1_000_000)}))
	if _, ok := errorsOf(body)["customer"]; status != 422 || !ok {
		t.Fatalf("status %d", status)
	}
}

func TestOversizedBodyIsRejectedBeforeValidation(t *testing.T) {
	e := newEnv(t, nil)
	// Invalid amount AND too large: the size check wins.
	pad := strings.Repeat("a", 1_048_577)
	status, _, _ := e.post(t, `{"order_id":"","amount":"abc","customer":"`+pad+`"}`)
	if status != 413 {
		t.Fatalf("status %d", status)
	}
}

func TestFailingAuditHidesTheCause(t *testing.T) {
	e := newEnv(t, func(wf *workflow.Order) {
		wf.Audit = workflow.ReactionFunc(func(context.Context, *workflow.RunContext) (map[string]any, error) {
			return nil, errors.New("secret database path /var/www/db.sqlite")
		})
	})
	status, body, raw := e.post(t, orderJSON(t, nil))
	if status != 500 || body["message"] != "Workflow execution failed." || body["failed_node"] != "audit" {
		t.Fatalf("status %d body %v", status, body)
	}
	if n := body["nodes"].([]any)[1].(map[string]any); n["status"] != "failed" {
		t.Errorf("nodes[1] = %v", n)
	}
	lower := strings.ToLower(raw)
	for _, leak := range []string{"secret database path", "trace", "exception", "/var/www"} {
		if strings.Contains(lower, leak) {
			t.Errorf("response leaks %q: %s", leak, raw)
		}
	}
}

func TestConcurrentWritesDoNotLockTheDatabase(t *testing.T) {
	e := newEnv(t, nil)
	const n = 100
	errs := make(chan string, n)
	for i := 0; i < n; i++ {
		go func() {
			resp, err := http.Post(e.srv.URL+"/api/poc/orders", "application/json",
				bytes.NewBufferString(`{"order_id":"C-1","amount":10}`))
			if err != nil {
				errs <- err.Error()
				return
			}
			defer resp.Body.Close()
			_, _ = io.Copy(io.Discard, resp.Body)
			if resp.StatusCode != 201 {
				errs <- resp.Status
				return
			}
			errs <- ""
		}()
	}
	for i := 0; i < n; i++ {
		if msg := <-errs; msg != "" {
			t.Error(msg)
		}
	}
	if e.count(t) != n {
		t.Errorf("rows: %d, want %d", e.count(t), n)
	}
}
