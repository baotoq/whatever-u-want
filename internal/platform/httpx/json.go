package httpx

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
)

const maxBodyBytes = 64 << 10

type ErrorBody struct {
	Error  string            `json:"error"`
	Fields map[string]string `json:"fields,omitempty"`
}

type FieldErrors map[string]string

func (f FieldErrors) Error() string { return "validation failed" }

var ErrNotFound = errors.New("not found")

type ConflictError struct {
	Body any
}

func (c ConflictError) Error() string { return "conflict" }

func DecodeJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	if err := ReadJSON(w, r, dst); err != nil {
		WriteJSON(w, http.StatusBadRequest, ErrorBody{Error: "invalid_body"})
		return false
	}
	return true
}

func ReadJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return err
	}
	if _, err := dec.Token(); !errors.Is(err, io.EOF) {
		return errors.New("more than one JSON value")
	}
	return nil
}

func WriteText(w http.ResponseWriter, status int, text string) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if _, err := io.WriteString(w, text); err != nil {
		slog.Error("write response failed", "error", err)
	}
}

func WriteJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if body == nil {
		return
	}
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Error("encode response failed", "error", err)
	}
}

func WriteError(w http.ResponseWriter, r *http.Request, err error) {
	var fields FieldErrors
	var conflict ConflictError
	switch {
	case errors.As(err, &fields):
		WriteJSON(w, http.StatusUnprocessableEntity, ErrorBody{Error: "validation_failed", Fields: fields})
	case errors.Is(err, ErrNotFound):
		WriteJSON(w, http.StatusNotFound, ErrorBody{Error: "not_found"})
	case errors.As(err, &conflict):
		WriteJSON(w, http.StatusConflict, conflict.Body)
	default:
		slog.ErrorContext(r.Context(), "request failed", "path", r.URL.Path, "error", err)
		WriteJSON(w, http.StatusInternalServerError, ErrorBody{Error: "internal"})
	}
}
