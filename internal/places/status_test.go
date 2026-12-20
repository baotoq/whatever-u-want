package places

import (
	"errors"
	"testing"

	"github.com/baotoq/whatever-u-want/ent/place"
)

func TestNextForStatusChange(t *testing.T) {
	cases := []struct {
		name    string
		current place.Status
		want    place.Status
		next    place.Status
		err     error
	}{
		{"mark been there", place.StatusWantToTry, place.StatusBeenThere, place.StatusBeenThere, nil},
		{"back to want to try", place.StatusBeenThere, place.StatusWantToTry, place.StatusWantToTry, nil},
		{"blacklisted only via blacklist", place.StatusWantToTry, place.StatusBlacklisted, "", ErrUseBlacklist},
		{"blacklisted must be restored first", place.StatusBlacklisted, place.StatusBeenThere, "", ErrIsBlacklisted},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			current, want := tc.current, tc.want

			// Act
			next, err := NextForStatusChange(current, want)

			// Assert
			if !errors.Is(err, tc.err) || next != tc.next {
				t.Errorf("got (%q, %v), want (%q, %v)", next, err, tc.next, tc.err)
			}
		})
	}
}

func TestBlacklistAndRestoreReturnToPreviousStatus(t *testing.T) {
	// Arrange
	current := place.StatusBeenThere

	// Act
	previous, errBlacklist := PreviousForBlacklist(current)
	_, errTwice := PreviousForBlacklist(place.StatusBlacklisted)
	restored, errRestore := NextForRestore(place.StatusBlacklisted, previous)
	_, errNotBlacklisted := NextForRestore(place.StatusWantToTry, previous)

	// Assert
	if errBlacklist != nil || errRestore != nil {
		t.Fatalf("unexpected errors: %v, %v", errBlacklist, errRestore)
	}
	if restored != place.StatusBeenThere {
		t.Errorf("restored = %q, want been_there", restored)
	}
	if !errors.Is(errTwice, ErrAlreadyBlacklist) || !errors.Is(errNotBlacklisted, ErrNotBlacklisted) {
		t.Errorf("errors = %v, %v", errTwice, errNotBlacklisted)
	}
}
