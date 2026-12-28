# UI Contract: Going Back Goes Back

No API change. For every page:

| Use | For |
|---|---|
| `<BackButton href label />` | The arrow at the top; `href` is `/` and the name is "Quay lại" unless given |
| `useGoBack()(href)` | Leaving a page after something was done, such as saving |

Neither an ordinary `Link` nor `router.push` leads back to a page.
