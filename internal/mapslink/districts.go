package mapslink

import (
	_ "embed"
	"encoding/json"
	"regexp"
	"sync"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

//go:embed districts.json
var districtsJSON []byte

type district struct {
	Name  string         `json:"name"`
	Rings [][][2]float64 `json:"rings"`
}

var numbered = regexp.MustCompile(`^quan (\d+)$`)

var loadDistricts = sync.OnceValues(func() ([]district, map[string]string) {
	var ds []district
	if err := json.Unmarshal(districtsJSON, &ds); err != nil {
		panic("mapslink: bad districts.json: " + err.Error())
	}
	aliases := map[string]string{}
	for _, d := range ds {
		key := textkey.Fold(d.Name)
		switch {
		case key == "thu duc":
			aliases["quan thu duc"] = d.Name
		case key == "da lat":
			for _, a := range []string{"da lat", "dalat", "thanh pho da lat", "tp da lat", "tp. da lat", "tp.da lat"} {
				aliases[a] = d.Name
			}
		case numbered.MatchString(key):
			n := numbered.FindStringSubmatch(key)[1]
			for _, a := range []string{key, "q." + n, "q. " + n, "q" + n, "district " + n} {
				aliases[a] = d.Name
			}
		default:
			for _, a := range []string{key, "quan " + key, "huyen " + key, key + " district"} {
				aliases[a] = d.Name
			}
		}
	}
	return ds, aliases
})

func ByPoint(lat, lng float64) (string, bool) {
	ds, _ := loadDistricts()
	for _, d := range ds {
		for _, ring := range d.Rings {
			if inRing(ring, lng, lat) {
				return d.Name, true
			}
		}
	}
	return "", false
}

func ByAddress(segments []string) (string, bool) {
	_, aliases := loadDistricts()
	for i := len(segments) - 1; i >= 0; i-- {
		if name, ok := aliases[textkey.Fold(segments[i])]; ok {
			return name, true
		}
	}
	return "", false
}

func inRing(ring [][2]float64, x, y float64) bool {
	inside := false
	for i, j := 0, len(ring)-1; i < len(ring); j, i = i, i+1 {
		xi, yi := ring[i][0], ring[i][1]
		xj, yj := ring[j][0], ring[j][1]
		if (yi > y) != (yj > y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi {
			inside = !inside
		}
	}
	return inside
}

func DistrictNames() []string {
	ds, _ := loadDistricts()
	names := make([]string, len(ds))
	for i, d := range ds {
		names[i] = d.Name
	}
	return names
}
