package route

import (
	"net/http"

	"github.com/baotoq/whatever-u-want/internal/api"
)

func GET(w http.ResponseWriter, r *http.Request)    { api.Handler().ServeHTTP(w, r) }
func POST(w http.ResponseWriter, r *http.Request)   { api.Handler().ServeHTTP(w, r) }
func PUT(w http.ResponseWriter, r *http.Request)    { api.Handler().ServeHTTP(w, r) }
func PATCH(w http.ResponseWriter, r *http.Request)  { api.Handler().ServeHTTP(w, r) }
func DELETE(w http.ResponseWriter, r *http.Request) { api.Handler().ServeHTTP(w, r) }
