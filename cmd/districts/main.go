// Command districts turns a geoBoundaries VNM ADM2 GeoJSON file into
// internal/districts/districts.json: the pre-2025 districts of Ho Chi Minh City and Đà Lạt.
//
// Usage: go run ./cmd/districts <geoBoundaries-VNM-ADM2.geojson> internal/districts/districts.json
package main

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"sort"
)

var displayNames = map[string]string{
	"Quan 1": "Quận 1", "Quan 2": "Quận 2", "Quan 3": "Quận 3", "Quan 4": "Quận 4",
	"Quan 5": "Quận 5", "Quan 6": "Quận 6", "Quan 7": "Quận 7", "Quan 8": "Quận 8",
	"Quan 9": "Quận 9", "Quan 10": "Quận 10", "Quan 11": "Quận 11", "Quan 12": "Quận 12",
	"Binh Thanh": "Bình Thạnh", "Go Vap": "Gò Vấp", "Phu Nhuan": "Phú Nhuận",
	"Tan Binh": "Tân Bình", "Tan Phu": "Tân Phú", "Binh Tan": "Bình Tân", "Thu Duc": "Thủ Đức",
	"Binh Chanh": "Bình Chánh", "Can Gio": "Cần Giờ", "Cu Chi": "Củ Chi", "Hoc Mon": "Hóc Môn",
	"Nha Be": "Nhà Bè", "Da Lat": "Đà Lạt",
}

const (
	hcmMinLon = 106.3
	hcmMaxLon = 106.9
)

type featureCollection struct {
	Features []struct {
		Properties struct {
			ShapeName string `json:"shapeName"`
		} `json:"properties"`
		Geometry struct {
			Type        string          `json:"type"`
			Coordinates json.RawMessage `json:"coordinates"`
		} `json:"geometry"`
	} `json:"features"`
}

type district struct {
	Name  string         `json:"name"`
	Rings [][][2]float64 `json:"rings"`
}

func main() {
	if len(os.Args) != 3 {
		fmt.Fprintln(os.Stderr, "usage: districts <input.geojson> <output.json>")
		os.Exit(2)
	}
	if err := run(os.Args[1], os.Args[2]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(in, out string) error {
	raw, err := os.ReadFile(in)
	if err != nil {
		return err
	}
	var fc featureCollection
	if err := json.Unmarshal(raw, &fc); err != nil {
		return err
	}

	var districts []district
	for _, f := range fc.Features {
		name, ok := displayNames[f.Properties.ShapeName]
		if !ok {
			continue
		}
		rings, err := outerRings(f.Geometry.Type, f.Geometry.Coordinates)
		if err != nil {
			return fmt.Errorf("%s: %w", f.Properties.ShapeName, err)
		}
		if name != "Đà Lạt" && !insideHCMBand(rings) {
			continue
		}
		districts = append(districts, district{Name: name, Rings: rings})
	}
	if len(districts) != len(displayNames) {
		return fmt.Errorf("found %d districts, want %d", len(districts), len(displayNames))
	}
	sort.Slice(districts, func(i, j int) bool { return districts[i].Name < districts[j].Name })

	data, err := json.Marshal(districts)
	if err != nil {
		return err
	}
	return os.WriteFile(out, data, 0o644)
}

func outerRings(kind string, coords json.RawMessage) ([][][2]float64, error) {
	var polygons [][][][2]float64
	switch kind {
	case "Polygon":
		var p [][][2]float64
		if err := json.Unmarshal(coords, &p); err != nil {
			return nil, err
		}
		polygons = [][][][2]float64{p}
	case "MultiPolygon":
		if err := json.Unmarshal(coords, &polygons); err != nil {
			return nil, err
		}
	default:
		return nil, fmt.Errorf("unexpected geometry %s", kind)
	}
	rings := make([][][2]float64, 0, len(polygons))
	for _, p := range polygons {
		ring := make([][2]float64, len(p[0]))
		for i, pt := range p[0] {
			ring[i] = [2]float64{round5(pt[0]), round5(pt[1])}
		}
		rings = append(rings, ring)
	}
	return rings, nil
}

func insideHCMBand(rings [][][2]float64) bool {
	minLon := math.Inf(1)
	for _, r := range rings {
		for _, pt := range r {
			minLon = math.Min(minLon, pt[0])
		}
	}
	return minLon > hcmMinLon && minLon < hcmMaxLon
}

func round5(v float64) float64 {
	return math.Round(v*1e5) / 1e5
}
