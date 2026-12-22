package photos

import (
	"bytes"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"testing"
)

func picture(width, height int) image.Image {
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	for y := range height {
		for x := range width {
			img.Set(x, y, color.RGBA{uint8(x), uint8(y), uint8(x + y), 255})
		}
	}
	return img
}

func jpegOf(t *testing.T, width, height int) []byte {
	t.Helper()
	var b bytes.Buffer
	if err := jpeg.Encode(&b, picture(width, height), nil); err != nil {
		t.Fatalf("encode: %v", err)
	}
	return b.Bytes()
}

func TestReencodeDropsMetadata(t *testing.T) {
	// Arrange
	plain := jpegOf(t, 64, 48)
	exif := append([]byte("Exif\x00\x00"), []byte("GPS 10.7769,106.7009")...)
	segment := append([]byte{0xFF, 0xE1, 0, byte(len(exif) + 2)}, exif...)
	tagged := append(append(bytes.Clone(plain[:2]), segment...), plain[2:]...)

	// Act
	out, err := reencode(tagged, largeSide, maxLargeBytes)

	// Assert
	if err != nil {
		t.Fatalf("reencode: %v", err)
	}
	if bytes.Contains(out, []byte("GPS")) || bytes.Contains(out, []byte("Exif")) {
		t.Error("metadata survived")
	}
	if size, err := jpeg.DecodeConfig(bytes.NewReader(out)); err != nil || size.Width != 64 || size.Height != 48 {
		t.Errorf("size = %dx%d, %v", size.Width, size.Height, err)
	}
}

func TestReencodeRefusesWhatIsNotAPhotoOfTheRightSize(t *testing.T) {
	var pngFile bytes.Buffer
	if err := png.Encode(&pngFile, picture(10, 10)); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	whole := jpegOf(t, 200, 200)
	tests := []struct {
		name string
		raw  []byte
		want error
	}{
		{"png", pngFile.Bytes(), errNotAPhoto},
		{"script", []byte("<script>alert(1)</script>"), errNotAPhoto},
		{"cut off", whole[:len(whole)/2], errNotAPhoto},
		{"empty", nil, errNotAPhoto},
		{"too many pixels", jpegOf(t, largeSide+1, 10), errTooLarge},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			_, err := reencode(tt.raw, largeSide, maxLargeBytes)

			// Assert
			if !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
}
