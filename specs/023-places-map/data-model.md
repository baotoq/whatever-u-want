# Data Model: Map of Saved Places

No table changes. The positions are those of [feature 010](../010-nearby-places/data-model.md), already part of each place.

| `position` | On the map |
|---|---|
| exact | Filled pin |
| an estimate from the place ID | Dashed pin, "vị trí gần đúng" |
| null | Not on the map; listed below it |

| Place | Pin |
|---|---|
| regular (feature 024) | ⭐ |
| rejected, when shown by the filter | red |

While the app is open it remembers the middle and the zoom of the map together with the places shown, so that coming back finds the same view. Other
filters start with a view of all their places.
