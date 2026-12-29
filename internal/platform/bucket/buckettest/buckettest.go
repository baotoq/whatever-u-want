package buckettest

import (
	"io"
	"maps"
	"net/http"
	"net/http/httptest"
	"slices"
	"sync"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/platform/bucket"
)

type Server struct {
	mu      sync.Mutex
	objects map[string][]byte
	broken  bool
	config  bucket.Config
}

func New(t *testing.T) *Server {
	t.Helper()
	s := &Server{objects: map[string][]byte{}}
	web := httptest.NewServer(s)
	t.Cleanup(web.Close)
	s.config = bucket.Config{Endpoint: web.URL, Region: "test", KeyID: "test", Secret: "test"}
	return s
}

func (s *Server) Bucket() *bucket.Bucket {
	return bucket.New(s.config)
}

func (s *Server) ReadOnly() *bucket.Bucket {
	c := s.config
	c.ReadOnly = true
	return bucket.New(c)
}

func (s *Server) Break(broken bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.broken = broken
}

func (s *Server) Keys() []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return slices.Sorted(maps.Keys(s.objects))
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.broken {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	switch r.Method {
	case http.MethodPut:
		data, err := io.ReadAll(r.Body)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		s.objects[r.URL.Path] = data
	case http.MethodGet:
		data, ok := s.objects[r.URL.Path]
		if !ok {
			w.WriteHeader(http.StatusNotFound)
			_, _ = io.WriteString(w, `<Error><Code>NoSuchKey</Code></Error>`)
			return
		}
		_, _ = w.Write(data)
	case http.MethodDelete:
		delete(s.objects, r.URL.Path)
		w.WriteHeader(http.StatusNoContent)
	}
}
