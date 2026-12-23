package photos

import (
	"bytes"
	"errors"
	"image"
	"image/color"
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
	img, err := decode(raw, maxSide)
	if err != nil {
		return nil, err
	}
	return encode(img, maxBytes)
}

func shrink(raw []byte, side, maxBytes int) ([]byte, error) {
	img, err := decode(raw, largeSide)
	if err != nil {
		return nil, err
	}
	return encode(scaleDown(img, side), maxBytes)
}

func scaleDown(img image.Image, side int) image.Image {
	b := img.Bounds()
	longest := max(b.Dx(), b.Dy())
	if longest <= side {
		return img
	}
	out := image.NewRGBA(image.Rect(0, 0, max(1, b.Dx()*side/longest), max(1, b.Dy()*side/longest)))
	size := out.Bounds()
	for y := range size.Dy() {
		top, bottom := b.Dy()*y/size.Dy(), b.Dy()*(y+1)/size.Dy()
		for x := range size.Dx() {
			left, right := b.Dx()*x/size.Dx(), b.Dx()*(x+1)/size.Dx()
			var red, green, blue, n uint32
			for sy := top; sy < bottom; sy++ {
				for sx := left; sx < right; sx++ {
					r, g, bl, _ := img.At(b.Min.X+sx, b.Min.Y+sy).RGBA()
					red, green, blue, n = red+r>>8, green+g>>8, blue+bl>>8, n+1
				}
			}
			out.SetRGBA(x, y, color.RGBA{uint8(red / n), uint8(green / n), uint8(blue / n), 255})
		}
	}
	return out
}

func decode(raw []byte, maxSide int) (image.Image, error) {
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
	return img, nil
}

func encode(img image.Image, maxBytes int) ([]byte, error) {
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
