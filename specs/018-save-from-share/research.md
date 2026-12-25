# Research: Save a Place from the Share Button

## R1. A shortcut, not the app itself

A web app gets into the share sheet through `share_target` in its manifest. Safari does not know it, up to iOS 27: it is missing in
[WebKit's manifest code](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/applicationmanifest/ApplicationManifest.h), and the
[request for it](https://bugs.webkit.org/show_bug.cgi?id=194593) has been open since 2019. Apple's Phím tắt can
[take shared content](https://support.apple.com/guide/shortcuts/receive-onscreen-items-apd350ce757a/ios) and
[send it to an address](https://support.apple.com/guide/shortcuts/request-your-first-api-apd58d46713f/ios).

- Rejected: a bot in a chat app. It needs another account and hands the links to a third party.

## R2. What the shortcut does

Three actions: a text with the key, one POST with key and shared content, one notification with the answer. Everything else is on the server, so
the shortcut never has to be updated.

- The answer is plain text. A notification can show it as it is, without steps to take it apart.
- The key is in the body, not in the address, so it does not end up in request logs.
- The shared content goes as it is; the server finds the link in it. On a real iPhone "Get URLs from Input" turned a Google Maps share into
  the text of a web page ([report](https://github.com/steven-panxd/google-apple-maps-converter/commit/0b559afd)).
- With nothing shared it takes the clipboard, so it also works from the home screen or by voice.

## R3. A key of its own

A session would work too, but it opens everything. The key only saves places: 32 random bytes, stored as SHA-256 like sessions, one per partner.

- Rejected: asking for the key while installing ("import questions"). On iOS 27.0 "Thêm phím tắt" then does nothing
  ([report](https://github.com/KeepEssenceApp/web/blob/HEAD/docs/pitfalls.md)). So the key is pasted into the first field afterwards.

## R4. Handing out the shortcut

An iPhone only takes shortcuts signed by Apple's service. `scripts/build-shortcut.mjs` builds the file, `shortcuts sign --mode anyone` on a Mac
signs it, and the app serves it. On 2026-12-25 this worked on macOS 27.3 without an Apple account. The signed file holds the same actions as
the built one; its certificate ends on 18 January 2028.

- Another project tried the ways on a real iPhone ([issue](https://github.com/loukas-hackathon/michael-hachathon/issues/525),
  [fix](https://github.com/loukas-hackathon/michael-hachathon/pull/526)): the file has to be served inline as
  `application/x-apple-shortcut` and opened in the same window. In a new window the sheet stays blank, and as a download it ends up in the
  files. iOS names the shortcut after the file.
- The app on the home screen has no way back from that page and has to be closed. So copying the key comes first, and the rest happens in Phím tắt.
- An iCloud link opens Phím tắt right away and leaves the app alone. It can only be made on a device with an Apple account; once there is one,
  it replaces the file.

## R5. Risk: the host may ask for a browser

Vercel's protection sometimes answers with a browser check, and on the free plan a path
[cannot be exempted](https://vercel.com/docs/vercel-firewall/ddos-mitigation). A shortcut cannot pass it; the notification would show the text of
that page. On 2026-12-25 a request through Apple's network code got through while `curl` from the same computer did not.
