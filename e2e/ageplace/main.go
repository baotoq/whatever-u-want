package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"os"
	"strconv"

	"github.com/jackc/pgx/v5"
)

func main() {
	if err := run(context.Background(), os.Args[1:]); err != nil {
		slog.Error("aging a place failed", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string) error {
	if len(args) != 2 {
		return errors.New("usage: ageplace <place id> <days>")
	}
	days, err := strconv.Atoi(args[1])
	if err != nil {
		return err
	}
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
	tag, err := conn.Exec(ctx, "UPDATE places SET created_at = created_at - make_interval(days => $2) WHERE id = $1", args[0], days)
	if err == nil && tag.RowsAffected() != 1 {
		err = errors.New("no such place")
	}
	return err
}
