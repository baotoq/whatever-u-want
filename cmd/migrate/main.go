package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"os"
	"strings"
	"time"

	atlasmigrate "ariga.io/atlas/sql/migrate"
	"ariga.io/atlas/sql/sqltool"
	"entgo.io/ent/dialect"
	"entgo.io/ent/dialect/sql/schema"
	"github.com/baotoq/whatever-u-want/ent/migrate"
	gomigrate "github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/pgx/v5"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
)

const migrationsDir = "ent/migrate/migrations"

func main() {
	if err := run(context.Background(), os.Args[1:]); err != nil {
		slog.Error("migrate failed", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string) error {
	if len(args) == 0 {
		return errors.New("usage: migrate up | diff <name> | new <name> | rehash")
	}
	switch args[0] {
	case "up":
		return up(databaseURL())
	case "diff":
		if len(args) != 2 {
			return errors.New("usage: migrate diff <name>")
		}
		return diff(ctx, databaseURL(), args[1])
	case "rehash":
		return rehash()
	case "new":
		if len(args) != 2 {
			return errors.New("usage: migrate new <name>")
		}
		return newMigration(args[1])
	default:
		return fmt.Errorf("unknown command %q", args[0])
	}
}

func databaseURL() string {
	if u := os.Getenv("DATABASE_URL_UNPOOLED"); u != "" {
		return u
	}
	return os.Getenv("DATABASE_URL")
}

func up(dbURL string) error {
	if dbURL == "" {
		return errors.New("DATABASE_URL_UNPOOLED or DATABASE_URL must be set")
	}
	return applyUp(dbURL, migrationsDir)
}

func applyUp(dbURL, dir string) error {
	target, err := pgx5URL(dbURL)
	if err != nil {
		return err
	}
	m, err := gomigrate.New("file://"+dir, target)
	if err != nil {
		return fmt.Errorf("open migrations: %w", err)
	}
	defer m.Close()
	if err := m.Up(); err != nil && !errors.Is(err, gomigrate.ErrNoChange) {
		return fmt.Errorf("apply migrations: %w", err)
	}
	version, dirty, _ := m.Version()
	slog.Info("migrations applied", "version", version, "dirty", dirty)
	return nil
}

func pgx5URL(dbURL string) (string, error) {
	u, err := url.Parse(dbURL)
	if err != nil {
		return "", fmt.Errorf("parse database url: %w", err)
	}
	u.Scheme = "pgx5"
	return u.String(), nil
}

func diff(ctx context.Context, dbURL, name string) error {
	if dbURL == "" {
		return errors.New("DATABASE_URL must point at a local Postgres used to create a scratch database")
	}
	devURL, drop, err := scratchDatabase(ctx, dbURL)
	if err != nil {
		return err
	}
	defer drop()

	dir, err := sqltool.NewGolangMigrateDir(migrationsDir)
	if err != nil {
		return fmt.Errorf("open migration dir: %w", err)
	}
	sql.Register(dialect.Postgres, stdlib.GetDefaultDriver())
	return migrate.NamedDiff(ctx, devURL, name,
		schema.WithDir(dir),
		schema.WithMigrationMode(schema.ModeReplay),
		schema.WithDialect(dialect.Postgres),
		schema.WithFormatter(sqltool.GolangMigrateFormatter),
		schema.WithDropColumn(true),
		schema.WithDropIndex(true),
	)
}

func scratchDatabase(ctx context.Context, dbURL string) (string, func(), error) {
	conn, err := pgx.Connect(ctx, dbURL)
	if err != nil {
		return "", nil, fmt.Errorf("connect: %w", err)
	}
	name := fmt.Sprintf("migrate_dev_%d", time.Now().UnixNano())
	if _, err := conn.Exec(ctx, "CREATE DATABASE "+name); err != nil {
		conn.Close(ctx)
		return "", nil, fmt.Errorf("create scratch database: %w", err)
	}
	u, _ := url.Parse(dbURL)
	u.Path = "/" + name
	drop := func() {
		if _, err := conn.Exec(context.Background(), "DROP DATABASE IF EXISTS "+name+" WITH (FORCE)"); err != nil {
			slog.Warn("drop scratch database failed", "database", name, "error", err)
		}
		conn.Close(context.Background())
	}
	return u.String(), drop, nil
}

func newMigration(name string) error {
	dir, err := sqltool.NewGolangMigrateDir(migrationsDir)
	if err != nil {
		return fmt.Errorf("open migration dir: %w", err)
	}
	version := time.Now().UTC().Format("20060102150405")
	base := version + "_" + strings.ReplaceAll(name, " ", "_")
	for _, suffix := range []string{".up.sql", ".down.sql"} {
		if err := dir.WriteFile(base+suffix, nil); err != nil {
			return fmt.Errorf("write %s: %w", base+suffix, err)
		}
	}
	return rehash()
}

func rehash() error {
	dir, err := sqltool.NewGolangMigrateDir(migrationsDir)
	if err != nil {
		return fmt.Errorf("open migration dir: %w", err)
	}
	sum, err := dir.Checksum()
	if err != nil {
		return fmt.Errorf("checksum: %w", err)
	}
	return atlasmigrate.WriteSumFile(dir, sum)
}
