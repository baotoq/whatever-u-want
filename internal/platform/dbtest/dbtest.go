package dbtest

import (
	"context"
	"errors"
	"fmt"
	"math/rand/v2"
	"net/url"
	"os"
	"path/filepath"
	"testing"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
	gomigrate "github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/pgx/v5"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/jackc/pgx/v5"
)

const defaultURL = "postgres://postgres:postgres@localhost:5432/whatever_u_want?sslmode=disable"

func New(t *testing.T) *ent.Client {
	t.Helper()
	ctx := context.Background()

	baseURL := os.Getenv("TEST_DATABASE_URL")
	if baseURL == "" {
		baseURL = defaultURL
	}
	admin, err := pgx.Connect(ctx, baseURL)
	if err != nil {
		t.Fatalf("connect to test postgres (is `podman compose up -d` running?): %v", err)
	}

	name := fmt.Sprintf("test_%016x", rand.Uint64())
	if _, err := admin.Exec(ctx, "CREATE DATABASE "+name); err != nil {
		t.Fatalf("create test database: %v", err)
	}

	u, _ := url.Parse(baseURL)
	u.Path = "/" + name
	testURL := u.String()

	if err := migrateUp(testURL); err != nil {
		t.Fatalf("migrate test database: %v", err)
	}

	client, conn, err := db.Open(testURL)
	if err != nil {
		t.Fatalf("open test database: %v", err)
	}

	t.Cleanup(func() {
		client.Close()
		conn.Close()
		if _, err := admin.Exec(context.Background(), "DROP DATABASE IF EXISTS "+name+" WITH (FORCE)"); err != nil {
			t.Logf("drop test database %s: %v", name, err)
		}
		admin.Close(context.Background())
	})
	return client
}

func migrateUp(dbURL string) error {
	dir, err := migrationsDir()
	if err != nil {
		return err
	}
	u, _ := url.Parse(dbURL)
	u.Scheme = "pgx5"
	m, err := gomigrate.New("file://"+dir, u.String())
	if err != nil {
		return err
	}
	defer m.Close()
	if err := m.Up(); err != nil && !errors.Is(err, gomigrate.ErrNoChange) {
		return err
	}
	return nil
}

func migrationsDir() (string, error) {
	dir, err := os.Getwd()
	if err != nil {
		return "", err
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "go.mod")); err == nil {
			return filepath.Join(dir, "ent", "migrate", "migrations"), nil
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return "", errors.New("go.mod not found above the test directory")
		}
		dir = parent
	}
}
