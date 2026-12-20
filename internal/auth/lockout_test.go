package auth

import (
	"testing"
	"time"
)

var t0 = time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC)

func failTimes(s LockState, start time.Time, n int, step time.Duration) LockState {
	for i := range n {
		s = s.AfterFailure(start.Add(time.Duration(i) * step))
	}
	return s
}

func TestFirstFailureOpensWindow(t *testing.T) {
	// Arrange
	s := LockState{}

	// Act
	got := s.AfterFailure(t0)

	// Assert
	if got.FailedAttempts != 1 || got.FirstFailedAt == nil || !got.FirstFailedAt.Equal(t0) || got.LockedUntil != nil {
		t.Fatalf("unexpected state after first failure: %+v", got)
	}
}

func TestFifthFailureInsideWindowLocks(t *testing.T) {
	// Arrange
	s := failTimes(LockState{}, t0, 4, time.Minute)

	// Act
	got := s.AfterFailure(t0.Add(10 * time.Minute))

	// Assert
	locked, until := got.Locked(t0.Add(10 * time.Minute))
	if !locked || !until.Equal(t0.Add(25*time.Minute)) {
		t.Fatalf("want locked until %v, got locked=%v until=%v", t0.Add(25*time.Minute), locked, until)
	}
}

func TestFourFailuresDoNotLock(t *testing.T) {
	// Arrange
	s := LockState{}

	// Act
	got := failTimes(s, t0, 4, time.Minute)

	// Assert
	if locked, _ := got.Locked(t0.Add(4 * time.Minute)); locked {
		t.Fatalf("four failures must not lock: %+v", got)
	}
}

func TestFailureAfterWindowRestartsCount(t *testing.T) {
	// Arrange
	s := failTimes(LockState{}, t0, 4, time.Minute)

	// Act
	got := s.AfterFailure(t0.Add(16 * time.Minute))

	// Assert
	if got.FailedAttempts != 1 || !got.FirstFailedAt.Equal(t0.Add(16*time.Minute)) {
		t.Fatalf("window should restart: %+v", got)
	}
}

func TestLockExpiresAfterFifteenMinutes(t *testing.T) {
	// Arrange
	s := failTimes(LockState{}, t0, 5, time.Second)

	// Act
	locked, _ := s.Locked(t0.Add(4*time.Second + 15*time.Minute))

	// Assert
	if locked {
		t.Fatalf("lock should have expired: %+v", s)
	}
}

func TestSuccessClearsState(t *testing.T) {
	// Arrange
	s := failTimes(LockState{}, t0, 3, time.Minute)

	// Act
	got := s.AfterSuccess()

	// Assert
	if got.FailedAttempts != 0 || got.FirstFailedAt != nil || got.LockedUntil != nil {
		t.Fatalf("success must clear state: %+v", got)
	}
}
