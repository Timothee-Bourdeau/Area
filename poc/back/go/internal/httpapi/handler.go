// Package httpapi is the HTTP layer (Gin): size limit, strict validation, JSON
// responses. It runs the workflow and maps its errors to status codes.
package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"

	"area/poc/go/internal/workflow"
)

// Runner runs the order workflow.
type Runner interface {
	Run(ctx context.Context, trigger map[string]any) (*workflow.Result, error)
}

// Options are the limits read from the environment.
type Options struct {
	MaxAmount    float64
	MaxBodyBytes int64
}

// New returns the Gin engine with its routes. Gin is built with gin.New(): only
// the recovery middleware is added, no per-request logger.
func New(runner Runner, opts Options) *gin.Engine {
	h := &handler{runner: runner, opts: opts}
	r := gin.New()
	r.Use(gin.Recovery())
	_ = r.SetTrustedProxies(nil)
	r.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{"message": "Not found."})
	})
	r.GET("/up", h.up)
	r.POST("/api/poc/orders", h.limitBody(), h.createOrder)
	return r
}

type handler struct {
	runner Runner
	opts   Options
}

func (h *handler) up(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// limitBody enforces the size limit before any parsing or validation.
// Content-Length catches the honest case; MaxBytesReader catches chunked bodies
// (the handler sees the error when it reads).
func (h *handler) limitBody() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.ContentLength > h.opts.MaxBodyBytes {
			tooLarge(c)
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, h.opts.MaxBodyBytes)
		c.Next()
	}
}

func (h *handler) createOrder(c *gin.Context) {
	data, err := io.ReadAll(c.Request.Body)
	if err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			tooLarge(c)
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"message": "Could not read the request body."})
		return
	}

	var body map[string]json.RawMessage
	if err := json.Unmarshal(data, &body); err != nil || body == nil {
		c.JSON(http.StatusBadRequest, map[string]string{"message": "The request body is not a valid JSON object."})
		return
	}

	o, errs := validateOrder(body, h.opts.MaxAmount)
	if len(errs) > 0 {
		c.JSON(http.StatusUnprocessableEntity, map[string]any{
			"message": "The given data was invalid.",
			"errors":  errs,
		})
		return
	}

	result, err := h.runner.Run(c.Request.Context(), map[string]any{
		"order_id": o.orderID,
		"amount":   o.amount,
		"currency": o.currency,
		"customer": o.customer,
	})
	if err != nil {
		var failed *workflow.FailedError
		switch {
		case errors.As(err, &failed):
			// The cause was logged by the engine. It is not sent to the client.
			c.JSON(http.StatusInternalServerError, map[string]any{
				"message":     "Workflow execution failed.",
				"run_id":      failed.RunID,
				"failed_node": failed.FailedNode,
				"nodes":       failed.Nodes,
			})
		default:
			slog.Error("unexpected workflow error", "error", err)
			c.JSON(http.StatusInternalServerError, map[string]string{"message": "Workflow execution failed."})
		}
		return
	}
	c.JSON(http.StatusCreated, result)
}

func tooLarge(c *gin.Context) {
	// Ask the server to close the connection: the rest of the body is not read.
	c.Header("Connection", "close")
	c.AbortWithStatusJSON(http.StatusRequestEntityTooLarge, gin.H{"message": "Request body too large."})
}
