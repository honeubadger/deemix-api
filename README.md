# deemix-api

A Vercel serverless API wrapping the [bambanah/deemix](https://github.com/bambanah/deemix) CLI library.

---

## Quick Start

### 1. Clone & install

```bash
git clone <your-repo>
cd deemix-api
npm install
```

### 2. Get your Deezer ARL

Your ARL (Account Refresh Login) is a session cookie from Deezer that authenticates requests.

1. Log in to [deezer.com](https://www.deezer.com) in your browser.
2. Open DevTools → Application → Cookies → `https://www.deezer.com`
3. Copy the value of the `arl` cookie.

### 3. Set environment variable

**Locally** – create a `.env.local` file:
```
DEEZER_ARL=your_arl_token_here
```

**On Vercel** – add `DEEZER_ARL` in Project Settings → Environment Variables.

### 4. Deploy

```bash
npm install -g vercel
vercel deploy
```

---

## API Endpoints

### `GET /api/health`

Verify authentication and return user info.

**Response**
```json
{
  "success": true,
  "status": "ok",
  "authenticated": true,
  "user": {
    "id": 1234567,
    "name": "YourName",
    "email": "you@example.com",
    "country": "US",
    "plan": "Premium"
  }
}
```

---

### `GET /api/search`

Search Deezer for tracks, albums, artists, or playlists.

| Query Param | Type | Default | Description |
|---|---|---|---|
| `q` | string | **required** | Search query |
| `type` | string | `track` | `track`, `album`, `artist`, or `playlist` |
| `limit` | number | `25` | Max results (1–100) |

**Example**
```
GET /api/search?q=Daft+Punk&type=track&limit=5
```

**Response**
```json
{
  "success": true,
  "query": "Daft Punk",
  "type": "track",
  "total": 1000,
  "results": [
    {
      "id": 3135556,
      "title": "One More Time",
      "artist": "Daft Punk",
      "album": "Discovery",
      "duration": 320,
      "preview": "https://cdns-preview-...",
      "link": "https://www.deezer.com/track/3135556",
      "cover": "https://e-cdns-images..."
    }
  ]
}
```

---

### `GET /api/track`

Fetch metadata for a single track.

| Query Param | Type | Description |
|---|---|---|
| `id` | string | Deezer track ID |

**Example**
```
GET /api/track?id=3135556
```

---

### `GET /api/album`

Fetch album metadata and full tracklist.

| Query Param | Type | Description |
|---|---|---|
| `id` | string | Deezer album ID |

**Example**
```
GET /api/album?id=302127
```

---

### `GET /api/playlist`

Fetch playlist metadata and full tracklist.

| Query Param | Type | Description |
|---|---|---|
| `id` | string | Deezer playlist ID |

**Example**
```
GET /api/playlist?id=1963962142
```

---

### `GET /api/artist`

Fetch artist metadata, optionally with top tracks.

| Query Param | Type | Default | Description |
|---|---|---|---|
| `id` | string | **required** | Deezer artist ID |
| `topTracks` | boolean | `false` | Include top 25 tracks |

**Example**
```
GET /api/artist?id=27&topTracks=true
```

---

### `GET /api/resolve`

Resolve a Deezer or Spotify share URL into structured metadata **without downloading anything**.
Use this to preview what a download will contain before calling `/api/download`.

| Query Param | Type | Default | Description |
|---|---|---|---|
| `url` | string | **required** | Deezer or Spotify share link |
| `bitrate` | number | `1` | `1`=MP3_128, `3`=MP3_320, `9`=FLAC |

**Example**
```
GET /api/resolve?url=https://www.deezer.com/track/3135556&bitrate=3
```

**Response (track)**
```json
{
  "success": true,
  "resolved": {
    "type": "track",
    "id": 3135556,
    "title": "One More Time",
    "artist": "Daft Punk",
    "album": "Discovery",
    "duration": 320,
    "isrc": "GBDUW0000059",
    "bitrate": 3
  }
}
```

**Response (album / playlist)**
```json
{
  "success": true,
  "resolved": {
    "type": "album",
    "id": 302127,
    "title": "Discovery",
    "artist": "Daft Punk",
    "trackCount": 14,
    "bitrate": 1,
    "tracks": [ ... ]
  }
}
```

---

### `POST /api/download`

Download a Deezer or Spotify link to the function's `/tmp` directory.

> **⚠️ Vercel `/tmp` is ephemeral and limited to ~512 MB.** For production, modify `api/download.js` to upload files to S3 / Cloudflare R2 / Supabase Storage and return a signed URL.

**Body (JSON)**

| Field | Type | Default | Description |
|---|---|---|---|
| `url` | string | **required** | Deezer or Spotify share link |
| `bitrate` | number | `1` | `1`=MP3_128, `3`=MP3_320, `9`=FLAC |

**Example**
```bash
curl -X POST https://your-api.vercel.app/api/download \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.deezer.com/track/3135556","bitrate":3}'
```

**Response**
```json
{
  "success": true,
  "uuid": "abc123",
  "type": "Single",
  "title": "One More Time",
  "artist": "Daft Punk",
  "bitrate": 3,
  "downloadDir": "/tmp/deemix-downloads",
  "tracks": 1,
  "downloadedPaths": ["/tmp/deemix-downloads/Daft Punk - One More Time.mp3"]
}
```

---

## Bitrate Values

| Value | Format | Notes |
|---|---|---|
| `1` | MP3 128 kbps | Default, available to all Deezer accounts |
| `3` | MP3 320 kbps | Requires Deezer Premium |
| `9` | FLAC (lossless) | Requires Deezer HiFi |

---

## Project Structure

```
deemix-api/
├── api/
│   ├── health.js       # GET  /api/health
│   ├── search.js       # GET  /api/search
│   ├── track.js        # GET  /api/track
│   ├── album.js        # GET  /api/album
│   ├── playlist.js     # GET  /api/playlist
│   ├── artist.js       # GET  /api/artist
│   ├── resolve.js      # GET  /api/resolve
│   └── download.js     # POST /api/download
├── lib/
│   ├── deezer.js       # Shared authenticated Deezer client
│   └── response.js     # JSON response helpers
├── vercel.json
└── package.json
```

---

## Error Responses

All errors follow this shape:

```json
{
  "success": false,
  "error": "Human-readable message",
  "details": "Optional technical details"
}
```

Common HTTP status codes:
- `400` – Bad request (missing or invalid parameters)
- `405` – Wrong HTTP method
- `422` – Link could not be resolved
- `500` – Internal / Deezer API error
- `503` – Authentication failure

---

## License

GPL-3.0 (inherited from deemix). Use responsibly and only with content you have rights to access.
