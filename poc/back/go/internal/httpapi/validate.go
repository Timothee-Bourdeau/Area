package httpapi

import (
	"bytes"
	"encoding/json"
	"math/big"
	"regexp"
	"unicode/utf8"
)

var orderIDPattern = regexp.MustCompile(`^[A-Za-z0-9_-]+$`)

// fieldErrors maps a field name to its messages.
type fieldErrors map[string][]string

func (e fieldErrors) add(field, msg string) { e[field] = append(e[field], msg) }

// order is the validated request.
type order struct {
	orderID  string
	amount   float64
	currency string
	customer any // string or nil
}

// validateOrder checks the decoded body. Types are strict: nothing is converted.
func validateOrder(body map[string]json.RawMessage, maxAmount float64) (*order, fieldErrors) {
	errs := fieldErrors{}
	o := &order{currency: "EUR"}

	// order_id
	if raw, ok := body["order_id"]; !ok || isNull(raw) {
		errs.add("order_id", "The order id field is required.")
	} else {
		var s string
		if err := json.Unmarshal(raw, &s); err != nil {
			errs.add("order_id", "The order id must be a string.")
		} else if n := utf8.RuneCountInString(s); n < 1 || n > 64 {
			errs.add("order_id", "The order id must be between 1 and 64 characters.")
		} else if !orderIDPattern.MatchString(s) {
			errs.add("order_id", "The order id format is invalid.")
		} else {
			o.orderID = s
		}
	}

	// amount
	if raw, ok := body["amount"]; !ok {
		errs.add("amount", "The amount field is required.")
	} else if msg := parseAmount(raw, maxAmount, &o.amount); msg != "" {
		errs.add("amount", msg)
	}

	// currency (optional; only an absent field means EUR, null is rejected)
	if raw, ok := body["currency"]; ok {
		var s string
		if err := json.Unmarshal(raw, &s); err != nil || (s != "EUR" && s != "USD" && s != "GBP") {
			errs.add("currency", "The selected currency is invalid.")
		} else {
			o.currency = s
		}
	}

	// customer (optional string or null)
	if raw, ok := body["customer"]; ok && !isNull(raw) {
		var s string
		if err := json.Unmarshal(raw, &s); err != nil {
			errs.add("customer", "The customer must be a string.")
		} else if utf8.RuneCountInString(s) > 120 {
			errs.add("customer", "The customer must not be greater than 120 characters.")
		} else {
			o.customer = s
		}
	}
	return o, errs
}

func isNull(raw json.RawMessage) bool {
	return bytes.Equal(bytes.TrimSpace(raw), []byte("null"))
}

// parseAmount accepts only a JSON number > 0, <= max, with at most 2 decimals.
// The check is done on the decimal text with big.Rat, so there is no float
// rounding error (10.123 is rejected, 49.99 is accepted).
func parseAmount(raw json.RawMessage, maxAmount float64, out *float64) string {
	text := bytes.TrimSpace(raw)
	if len(text) == 0 || (text[0] != '-' && (text[0] < '0' || text[0] > '9')) {
		return "The amount must be a number."
	}
	// The text is a valid JSON number: the body was already parsed as JSON.
	r, ok := new(big.Rat).SetString(string(text))
	if !ok {
		return "The amount must be a number."
	}
	if r.Sign() <= 0 {
		return "The amount must be greater than 0."
	}
	maxRat := new(big.Rat)
	if maxRat.SetFloat64(maxAmount) == nil || r.Cmp(maxRat) > 0 {
		return "The amount must not be greater than the maximum."
	}
	cents := new(big.Rat).Mul(r, big.NewRat(100, 1))
	if !cents.IsInt() {
		return "The amount must have at most 2 decimal places."
	}
	f, _ := r.Float64()
	*out = f
	return ""
}
