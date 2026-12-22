package districts

import (
	"math"
	"math/bits"
	"strconv"
	"strings"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

const cellLevels = 30

var (
	cellToIJ    = [4][4]int{{0, 1, 3, 2}, {0, 2, 3, 1}, {3, 2, 0, 1}, {3, 1, 0, 2}}
	cellToOrder = [4]int{1, 0, 0, 3}
)

// FromPlaceID reads the S2 cell number in the first half of a Google place ID. Google does not
// document it and about half of the cells lie kilometres away, so it only counts when the cell
// is in the district the place is known to be in.
func FromPlaceID(placeID, area string) (lat, lng float64, ok bool) {
	raw, _, found := strings.Cut(strings.TrimPrefix(placeID, "0x"), ":")
	id, err := strconv.ParseUint(raw, 16, 64)
	if !found || err != nil || id == 0 || id>>61 > 5 {
		return 0, 0, false
	}
	lat, lng = cellCenter(id)
	name, inside := ByPoint(lat, lng)
	if !inside {
		return 0, 0, false
	}
	named, _ := ByAddress([]string{area})
	if name != named && textkey.Fold(name) != textkey.Fold(area) {
		return 0, 0, false
	}
	return lat, lng, true
}

func cellCenter(id uint64) (lat, lng float64) {
	face := int(id >> 61)
	level := cellLevels - bits.TrailingZeros64(id)/2
	order := face & 1
	i, j := 0, 0
	for k := 1; k <= level; k++ {
		position := int(id>>(61-2*k)) & 3
		ij := cellToIJ[order][position]
		i, j = i<<1|ij>>1, j<<1|ij&1
		order ^= cellToOrder[position]
	}
	size := float64(int(1) << level)
	u, v := cellToFace((float64(i)+0.5)/size), cellToFace((float64(j)+0.5)/size)

	var x, y, z float64
	switch face {
	case 0:
		x, y, z = 1, u, v
	case 1:
		x, y, z = -u, 1, v
	case 2:
		x, y, z = -u, -v, 1
	case 3:
		x, y, z = -1, -v, -u
	case 4:
		x, y, z = v, -1, -u
	default:
		x, y, z = v, u, -1
	}
	return math.Atan2(z, math.Hypot(x, y)) * 180 / math.Pi, math.Atan2(y, x) * 180 / math.Pi
}

func cellToFace(s float64) float64 {
	if s >= 0.5 {
		return (4*s*s - 1) / 3
	}
	return (1 - 4*(1-s)*(1-s)) / 3
}
