# Contract: Map Service

No change to the app's own API: the page uses `GET /api/places` with its filters.

| Address | Used for |
|---|---|
| `https://tiles.openfreemap.org/styles/positron` | The style; it names the tiles, letters and icons on the same service |

- Loaded in the browser, without a key, only on `/map`.
- The style does not load: the page shows the message of the spec. A single tile that is missing later does not.
- The credits for OpenFreeMap, OpenMapTiles and OpenStreetMap stay on the map.
