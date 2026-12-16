# Hope

A magazine cover made of good news from 2026. Open it, then zoom in.

Plain HTML, CSS and JavaScript with no build step. Fonts come from Google Fonts.

## Add a headline

Copy a line in `headlines.js` and change it. The cover lays itself out again.

- `tier: 0` is the centre of the cover (keep to one or two)
- `tier: 1` is the ring around it (about 16)
- `tier: 2` is everywhere else

Headlines are quoted as published and link to the original. The short notes are our own words.

## After any change

Raise the `?v=` number on the three file links in `index.html`, so returning visitors get the new files straight away.

## Run it locally

    python3 -m http.server

## Publish

In the repository settings, under Pages, deploy from the `main` branch, root folder.
