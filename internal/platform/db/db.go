package db

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"sync"

	entsql "entgo.io/ent/dialect/sql"
	"github.com/baotoq/whatever-u-want/ent"
	_ "github.com/jackc/pgx/v5/stdlib"
)

var (
	client    *ent.Client
	sqlDB     *sql.DB
	clientErr error
	once      sync.Once
)

func Client() (*ent.Client, error) {
	once.Do(func() {
		url := os.Getenv("DATABASE_URL")
		if url == "" {
			clientErr = errors.New("DATABASE_URL is not set")
			return
		}
		client, sqlDB, clientErr = Open(url)
	})
	return client, clientErr
}

func SQL() (*sql.DB, error) {
	if _, err := Client(); err != nil {
		return nil, err
	}
	return sqlDB, nil
}

func Open(url string) (*ent.Client, *sql.DB, error) {
	conn, err := sql.Open("pgx", url)
	if err != nil {
		return nil, nil, fmt.Errorf("open database: %w", err)
	}
	conn.SetMaxOpenConns(5)
	drv := entsql.OpenDB("postgres", conn)
	return ent.NewClient(ent.Driver(drv)), conn, nil
}
