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
		slog.Error("forgetting the meals of earlier tests failed", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context) error {
	target := os.Getenv("DATABASE_URL")
	u, err := url.Parse(target)
	if err != nil {
		return errors.New("DATABASE_URL must name the e2e database")
	}
	if host := u.Hostname(); host != "localhost" && host != "127.0.0.1" {
		return fmt.Errorf("refusing to change a database on %q; e2e runs against local Postgres only", host)
	}
	conn, err := pgx.Connect(ctx, target)
	if err != nil {
		return err
	}
	defer conn.Close(ctx)
	_, err = conn.Exec(ctx, "DELETE FROM date_plans; DELETE FROM turn_downs; DELETE FROM picks")
	return err
}
