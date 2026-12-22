package mapslink

import (
	"context"
	"net/url"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/quota"
)

type Found struct {
	Found bool          `json:"found"`
	Place *places.Place `json:"place"`
}

func FindPosition(ctx context.Context, client *ent.Client, resolver LinkResolver, partnerID int, rawID string, now time.Time) (Found, error) {
	p, err := places.Get(ctx, client, rawID, now)
	if err != nil {
		return Found{}, err
	}
	link, isMaps := Extract(p.MapsURL)
	if p.Position != nil || !isMaps {
		return Found{Found: p.Position != nil, Place: p}, nil
	}

	final := link
	if u, _ := url.Parse(link); isShort(u) {
		if err := quota.Charge(ctx, client, partnerID, now); err != nil {
			return Found{}, err
		}
		network, cancel := context.WithTimeout(ctx, Budget)
		defer cancel()
		if resolved, err := resolver.Resolve(network, link); err == nil {
			final = resolved
		}
	}
	target := Parse(final)
	placeID := target.PlaceID
	if placeID == "" {
		if placeID, err = places.StoredMapsPlaceID(ctx, client, p.ID); err != nil {
			return Found{}, err
		}
	}
	updated, err := places.FillPosition(ctx, client, rawID, p.MapsURL, target.point(), placeID, now)
	if err != nil {
		return Found{}, err
	}
	return Found{Found: updated.Position != nil, Place: updated}, nil
}

func (t Target) point() *places.Point {
	if !t.HasPoint {
		return nil
	}
	return &places.Point{Lat: t.Lat, Lng: t.Lng}
}
