package auth

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/partner"
	"github.com/baotoq/whatever-u-want/ent/signinlock"
)

const signinLockID = 1

var (
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrPasscodeInUse      = errors.New("passcode already used by the other partner")
)

type LockedError struct {
	RetryAfter time.Time
}

func (e LockedError) Error() string { return "sign-in locked" }

var (
	dummyHash     string
	dummyHashOnce sync.Once
)

func SignIn(ctx context.Context, client *ent.Client, passcode string, now time.Time) (string, time.Time, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return "", time.Time{}, err
	}
	defer func() { _ = tx.Rollback() }()

	lock, err := loadLock(ctx, tx)
	if err != nil {
		return "", time.Time{}, err
	}
	state := LockState{FailedAttempts: lock.FailedAttempts, FirstFailedAt: lock.FirstFailedAt, LockedUntil: lock.LockedUntil}
	if locked, until := state.Locked(now); locked {
		return "", time.Time{}, LockedError{RetryAfter: until}
	}

	partners, err := tx.Partner.Query().All(ctx)
	if err != nil {
		return "", time.Time{}, fmt.Errorf("load partners: %w", err)
	}
	matched, err := matchPartner(partners, passcode)
	if err != nil {
		return "", time.Time{}, err
	}

	if matched == nil {
		if err := saveLock(ctx, tx, state.AfterFailure(now)); err != nil {
			return "", time.Time{}, err
		}
		if err := tx.Commit(); err != nil {
			return "", time.Time{}, err
		}
		return "", time.Time{}, ErrInvalidCredentials
	}

	if err := saveLock(ctx, tx, state.AfterSuccess()); err != nil {
		return "", time.Time{}, err
	}
	token, expires, err := createSession(ctx, tx.Client(), matched.ID, now)
	if err != nil {
		return "", time.Time{}, err
	}
	if err := tx.Commit(); err != nil {
		return "", time.Time{}, err
	}
	return token, expires, nil
}

func SetPartner(ctx context.Context, client *ent.Client, id int, displayName, passcode string) error {
	hash, err := HashPasscode(passcode)
	if err != nil {
		return err
	}
	others, err := client.Partner.Query().Where(partner.IDNEQ(id)).All(ctx)
	if err != nil {
		return fmt.Errorf("load other partner: %w", err)
	}
	for _, o := range others {
		same, err := VerifyPasscode(o.PasscodeHash, passcode)
		if err != nil {
			return err
		}
		if same {
			return ErrPasscodeInUse
		}
	}
	return client.Partner.Create().
		SetID(id).
		SetDisplayName(displayName).
		SetPasscodeHash(hash).
		OnConflictColumns(partner.FieldID).
		Update(func(u *ent.PartnerUpsert) {
			u.SetDisplayName(displayName)
			u.SetPasscodeHash(hash)
		}).
		Exec(ctx)
}

func matchPartner(partners []*ent.Partner, passcode string) (*ent.Partner, error) {
	if len(partners) == 0 {
		burnVerify(passcode)
		return nil, nil
	}
	var matched *ent.Partner
	for _, p := range partners {
		ok, err := VerifyPasscode(p.PasscodeHash, passcode)
		if err != nil {
			return nil, fmt.Errorf("verify passcode: %w", err)
		}
		if ok && matched == nil {
			matched = p
		}
	}
	return matched, nil
}

func loadLock(ctx context.Context, tx *ent.Tx) (*ent.SigninLock, error) {
	err := tx.SigninLock.Create().SetID(signinLockID).
		OnConflictColumns(signinlock.FieldID).Ignore().
		Exec(ctx)
	if err != nil {
		return nil, fmt.Errorf("ensure sign-in lock: %w", err)
	}
	lock, err := tx.SigninLock.Query().Where(signinlock.ID(signinLockID)).ForUpdate().Only(ctx)
	if err != nil {
		return nil, fmt.Errorf("load sign-in lock: %w", err)
	}
	return lock, nil
}

func saveLock(ctx context.Context, tx *ent.Tx, s LockState) error {
	u := tx.SigninLock.UpdateOneID(signinLockID).SetFailedAttempts(s.FailedAttempts)
	if s.FirstFailedAt != nil {
		u.SetFirstFailedAt(*s.FirstFailedAt)
	} else {
		u.ClearFirstFailedAt()
	}
	if s.LockedUntil != nil {
		u.SetLockedUntil(*s.LockedUntil)
	} else {
		u.ClearLockedUntil()
	}
	if err := u.Exec(ctx); err != nil {
		return fmt.Errorf("save sign-in lock: %w", err)
	}
	return nil
}

func burnVerify(passcode string) {
	dummyHashOnce.Do(func() {
		dummyHash, _ = HashPasscode("not-a-real-passcode")
	})
	_, _ = VerifyPasscode(dummyHash, passcode)
}
