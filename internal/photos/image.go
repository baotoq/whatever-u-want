package photos

import (
	"bytes"
	"errors"
	"image/jpeg"
)

const (
	largeSide     = 1600
	smallSide     = 320
	maxLargeInput = 500 << 10
	maxLargeBytes = 600 << 10
	maxSmallBytes = 60 << 10
)

var (
	errNotAPhoto = errors.New("not a usable jpeg")
	errTooLarge  = errors.New("photo too large")
)

func reencode(raw []byte, maxSide, maxBytes int) ([]byte, error) {
	size, err := jpeg.DecodeConfig(bytes.NewReader(raw))
	if err != nil {
		return nil, errNotAPhoto
	}
	if max(size.Width, size.Height) > maxSide {
		return nil, errTooLarge
	}
	img, err := jpeg.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, errNotAPhoto
	}
	for _, quality := range []int{82, 65, 50} {
		var out bytes.Buffer
		if err := jpeg.Encode(&out, img, &jpeg.Options{Quality: quality}); err != nil {
			return nil, err
		}
		if out.Len() <= maxBytes {
			return out.Bytes(), nil
		}
	}
	return nil, errTooLarge
}
