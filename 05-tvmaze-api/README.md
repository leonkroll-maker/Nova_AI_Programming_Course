# 05 – TVmaze Search

A minimal web page that searches TV shows through the public [TVmaze API](https://www.tvmaze.com/api). Goal: understand how to call an API from a web page and render the response.

## How it works

1. The user types a show name and presses Enter (or clicks **Search**).
2. The page calls `GET https://api.tvmaze.com/search/shows?q=<query>` with `fetch()`.
3. The JSON response (`[{ score, show }, ...]`) is rendered as poster cards: title, premiere year, network, status, rating, genres and a short summary.

The API needs no key and allows browser requests (CORS), so there is no backend and no `.env`.

Details handled in the code:
- `summary` arrives as raw HTML, so it is converted to plain text before display.
- All API strings are escaped before they are inserted into the page.
- Shows without a poster or rating show a placeholder / `N/A`.
- Loading, empty-result and error states are shown.

## Run

```bash
cd 05-tvmaze-api
python3 -m http.server 8001
# open http://localhost:8001
```

Opening `index.html` directly in the browser works as well.

## Requirements checklist

- [x] Search for a series by name
- [x] Results displayed from the TVmaze API
- [x] Runs locally as plain HTML (no deployment)

## Credits

Data & imagery provided by [TVmaze API](https://www.tvmaze.com/api) (CC BY-SA). Visual style based on `tvmaze_design_system.md` (slim version).
