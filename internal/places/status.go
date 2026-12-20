package places

import (
	"errors"

	"github.com/baotoq/whatever-u-want/ent/place"
)

var (
	ErrUseBlacklist     = errors.New("blacklisting goes through the blacklist action")
	ErrIsBlacklisted    = errors.New("place is blacklisted; restore it first")
	ErrAlreadyBlacklist = errors.New("place is already blacklisted")
	ErrNotBlacklisted   = errors.New("place is not blacklisted")
)

func NextForStatusChange(current, want place.Status) (place.Status, error) {
	if want == place.StatusBlacklisted {
		return "", ErrUseBlacklist
	}
	if current == place.StatusBlacklisted {
		return "", ErrIsBlacklisted
	}
	return want, nil
}

func PreviousForBlacklist(current place.Status) (place.Status, error) {
	if current == place.StatusBlacklisted {
		return "", ErrAlreadyBlacklist
	}
	return current, nil
}

func NextForRestore(current, previous place.Status) (place.Status, error) {
	if current != place.StatusBlacklisted {
		return "", ErrNotBlacklisted
	}
	return previous, nil
}
