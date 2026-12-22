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
		slog.Error("moving a row back in time failed", "error", err)
		os.Exit(1)
	}
}

var statements = map[string]string{
	"place": "UPDATE places SET created_at = created_at - make_interval(days => $2) WHERE id = $1",
	"pick":  "UPDATE picks SET picked_at = picked_at - make_interval(days => $2) WHERE id = $1",
}

func run(ctx context.Context, args []string) error {
	if len(args) != 3 || statements[args[0]] == "" {
		return errors.New("usage: shifttime place|pick <id> <days>")
	}
	days, err := strconv.Atoi(args[2])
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
	tag, err := conn.Exec(ctx, statements[args[0]], args[1], days)
	if err == nil && tag.RowsAffected() != 1 {
		err = errors.New("no such row")
	}
	return err
}
