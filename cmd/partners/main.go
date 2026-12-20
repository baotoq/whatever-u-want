package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"strconv"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
	"golang.org/x/term"
)

func main() {
	if err := run(context.Background(), os.Args[1:]); err != nil {
		slog.Error("partners failed", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string) error {
	if len(args) != 3 || args[0] != "set" {
		return errors.New(`usage: partners set <1|2> "<display name>"`)
	}
	slot, err := strconv.Atoi(args[1])
	if err != nil || (slot != 1 && slot != 2) {
		return errors.New("slot must be 1 or 2")
	}
	name := args[2]

	passcode, err := prompt(fmt.Sprintf("Passcode for %s: ", name))
	if err != nil {
		return err
	}
	confirm, err := prompt("Repeat passcode: ")
	if err != nil {
		return err
	}
	if passcode != confirm {
		return errors.New("passcodes do not match")
	}

	dbURL := os.Getenv("DATABASE_URL_UNPOOLED")
	if dbURL == "" {
		dbURL = os.Getenv("DATABASE_URL")
	}
	if dbURL == "" {
		return errors.New("DATABASE_URL_UNPOOLED or DATABASE_URL must be set")
	}
	client, conn, err := db.Open(dbURL)
	if err != nil {
		return err
	}
	defer conn.Close()

	if err := auth.SetPartner(ctx, client, slot, name, passcode); errors.Is(err, auth.ErrPasscodeInUse) {
		return errors.New("this passcode is already used by the other partner; pick a different one")
	} else if err != nil {
		return err
	}
	fmt.Printf("Partner %d (%s) saved.\n", slot, name)
	return nil
}

var stdinLines = bufio.NewScanner(os.Stdin)

func prompt(label string) (string, error) {
	if !term.IsTerminal(int(os.Stdin.Fd())) {
		if !stdinLines.Scan() {
			return "", errors.New("read passcode: no input on stdin")
		}
		return stdinLines.Text(), nil
	}
	fmt.Fprint(os.Stderr, label)
	b, err := term.ReadPassword(int(os.Stdin.Fd()))
	fmt.Fprintln(os.Stderr)
	if err != nil {
		return "", fmt.Errorf("read passcode: %w", err)
	}
	return string(b), nil
}
