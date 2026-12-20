package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
)

const (
	anhPasscode = "an-gi-cung-duoc"
	emPasscode  = "khong-sao-dau"
)

func setupPartners(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	ctx := context.Background()
	if err := SetPartner(ctx, client, 1, "Anh", anhPasscode); err != nil {
		t.Fatalf("set partner 1: %v", err)
	}
	if err := SetPartner(ctx, client, 2, "Em", emPasscode); err != nil {
		t.Fatalf("set partner 2: %v", err)
	}
	return client
}

func TestPasscodeIdentifiesPartner(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()

	// Act
	anhToken, expires, errAnh := SignIn(ctx, client, anhPasscode, t0)
	emToken, _, errEm := SignIn(ctx, client, emPasscode, t0)

	// Assert
	if errAnh != nil || errEm != nil {
		t.Fatalf("sign in: %v, %v", errAnh, errEm)
	}
	if !expires.Equal(t0.Add(SessionTTL)) {
		t.Errorf("expires = %v, want %v", expires, t0.Add(SessionTTL))
	}
	anh, _ := Authenticate(ctx, client, anhToken, t0.Add(time.Minute))
	em, _ := Authenticate(ctx, client, emToken, t0.Add(time.Minute))
	if anh.Partner.DisplayName != "Anh" || em.Partner.DisplayName != "Em" {
		t.Fatalf("wrong partners: %+v, %+v", anh.Partner, em.Partner)
	}
}

func TestWrongPasscodeIsRejected(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()

	// Act
	_, _, err := SignIn(ctx, client, "wrong-passcode", t0)

	// Assert
	if !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("want ErrInvalidCredentials, got %v", err)
	}
}

func TestFiveFailuresLockSignInForBothPartners(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()
	for i := range 5 {
		_, _, _ = SignIn(ctx, client, "wrong-passcode", t0.Add(time.Duration(i)*time.Minute))
	}

	// Act
	_, _, errAnh := SignIn(ctx, client, anhPasscode, t0.Add(5*time.Minute))
	_, _, errEm := SignIn(ctx, client, emPasscode, t0.Add(5*time.Minute))

	// Assert
	want := t0.Add(4*time.Minute + lockDuration)
	for _, err := range []error{errAnh, errEm} {
		var locked LockedError
		if !errors.As(err, &locked) || !locked.RetryAfter.Equal(want) {
			t.Fatalf("want LockedError until %v, got %v", want, err)
		}
	}
}

func TestSamePasscodeForBothPartnersIsRefused(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()

	// Act
	err := SetPartner(ctx, client, 2, "Em", anhPasscode)

	// Assert
	if !errors.Is(err, ErrPasscodeInUse) {
		t.Fatalf("want ErrPasscodeInUse, got %v", err)
	}
}

func TestSessionSlidesOnlyAfterAnHour(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()
	token, _, err := SignIn(ctx, client, anhPasscode, t0)
	if err != nil {
		t.Fatalf("sign in: %v", err)
	}

	// Act
	early, err1 := Authenticate(ctx, client, token, t0.Add(30*time.Minute))
	late, err2 := Authenticate(ctx, client, token, t0.Add(2*time.Hour))

	// Assert
	if err1 != nil || early.Refreshed {
		t.Fatalf("early check should not slide: %+v, %v", early, err1)
	}
	if err2 != nil || !late.Refreshed || !late.ExpiresAt.Equal(t0.Add(2*time.Hour+SessionTTL)) {
		t.Fatalf("late check should slide: %+v, %v", late, err2)
	}
}

func TestExpiredSessionIsRejected(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()
	token, _, err := SignIn(ctx, client, anhPasscode, t0)
	if err != nil {
		t.Fatalf("sign in: %v", err)
	}

	// Act
	_, err = Authenticate(ctx, client, token, t0.Add(SessionTTL+time.Second))

	// Assert
	if !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("want ErrUnauthenticated, got %v", err)
	}
}

func TestSignOutInvalidatesToken(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()
	token, _, err := SignIn(ctx, client, anhPasscode, t0)
	if err != nil {
		t.Fatalf("sign in: %v", err)
	}

	// Act
	if err := SignOut(ctx, client, token); err != nil {
		t.Fatalf("sign out: %v", err)
	}

	// Assert
	if _, err := Authenticate(ctx, client, token, t0.Add(time.Minute)); !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("want ErrUnauthenticated after sign-out, got %v", err)
	}
}
