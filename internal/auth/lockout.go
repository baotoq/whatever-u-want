package auth

import "time"

const (
	maxFailedAttempts = 5
	failureWindow     = 15 * time.Minute
	lockDuration      = 15 * time.Minute
)

type LockState struct {
	FailedAttempts int
	FirstFailedAt  *time.Time
	LockedUntil    *time.Time
}

func (s LockState) Locked(now time.Time) (bool, time.Time) {
	if s.LockedUntil != nil && now.Before(*s.LockedUntil) {
		return true, *s.LockedUntil
	}
	return false, time.Time{}
}

func (s LockState) AfterFailure(now time.Time) LockState {
	if s.FirstFailedAt == nil || now.Sub(*s.FirstFailedAt) >= failureWindow {
		return LockState{FailedAttempts: 1, FirstFailedAt: &now}
	}
	next := LockState{FailedAttempts: s.FailedAttempts + 1, FirstFailedAt: s.FirstFailedAt}
	if next.FailedAttempts >= maxFailedAttempts {
		until := now.Add(lockDuration)
		next.LockedUntil = &until
	}
	return next
}

func (s LockState) AfterSuccess() LockState {
	return LockState{}
}
