package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"os"

	"github.com/jackc/pgx/v5"
)

func main() {
	if err := run(context.Background()); err != nil {
		slog.Error("e2e database setup failed", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context) error {
	target, err := url.Parse(os.Getenv("DATABASE_URL"))
	if err != nil || target.Path == "" || target.Path == "/" {
		return errors.New("DATABASE_URL must name the e2e database")
	}
	if host := target.Hostname(); host != "localhost" && host != "127.0.0.1" {
		return fmt.Errorf("refusing to reset a database on %q; e2e runs against local Postgres only", host)
	}
	name := target.Path[1:]

	admin := *target
	admin.Path = "/postgres"
	conn, err := pgx.Connect(ctx, admin.String())
	if err != nil {
		return fmt.Errorf("connect to local postgres (is `podman compose up -d` running?): %w", err)
	}
	defer conn.Close(ctx)

	ident := pgx.Identifier{name}.Sanitize()
	if _, err := conn.Exec(ctx, "DROP DATABASE IF EXISTS "+ident+" WITH (FORCE)"); err != nil {
		return err
	}
	_, err = conn.Exec(ctx, "CREATE DATABASE "+ident)
	return err
}
