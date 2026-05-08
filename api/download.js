// api/download.js
// POST /api/download
//
// Body (JSON):
//   url      {string}  - Deezer or Spotify share link
//   bitrate  {number}  - 1=MP3_128, 3=MP3_320, 9=FLAC  (default: 1)
//
// Response:
//   { success, uuid, type, title, artist, downloadPath }
//
// NOTE: Vercel's /tmp has ~512 MB of ephemeral storage per invocation.
// For production use you should stream/upload files to S3 / Cloudflare R2
// and return a signed URL instead of a local path.

const path = require('path')
const os = require('os')
const { generateDownloadObject, downloader: { Downloader }, settings: { DEFAULTS } } = require('deemix')
const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

// Allowed bitrate values (mirrors deezer-js TrackFormats)
const BITRATE_MAP = {
  1: 1,   // MP3_128
  3: 3,   // MP3_320
  9: 9,   // FLAC
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return error(res, 405, 'Method Not Allowed')

  const { url, bitrate: rawBitrate = 1 } = req.body || {}

  if (!url || typeof url !== 'string') {
    return error(res, 400, 'Missing or invalid `url` in request body.')
  }

  const bitrate = BITRATE_MAP[Number(rawBitrate)] ?? 1
  const downloadDir = path.join(os.tmpdir(), 'deemix-downloads')

  try {
    const dz = await getDeezerClient()

    // Resolve the URL into a structured downloadObject (Single or Collection)
    const downloadObject = await generateDownloadObject(dz, url, bitrate)

    if (!downloadObject) {
      return error(res, 422, 'Could not resolve the provided URL. Make sure it is a valid Deezer or Spotify link.')
    }

    // Build download settings – write to /tmp
    const downloadSettings = {
      ...DEFAULTS,
      downloadLocation: downloadDir,
      maxBitrate: String(bitrate),
      fallbackBitrate: true,
      logErrors: false,
    }

    // Simple event listener to capture final file paths
    const downloadedPaths = []
    const listener = {
      send(event, data) {
        if (event === 'finishDownload') {
          // data is the download UUID
        }
        if (event === 'updateQueue') {
          if (data?.downloaded && data?.downloadPath) {
            downloadedPaths.push(data.downloadPath)
          }
        }
      }
    }

    const dl = new Downloader(dz, downloadObject, downloadSettings, listener)
    await dl.start()

    const type = downloadObject.__type__
    const title =
      type === 'Single'
        ? downloadObject.single?.trackAPI?.title ?? 'Unknown'
        : downloadObject.collection?.playlistAPI?.title ??
          downloadObject.collection?.albumAPI?.title ??
          'Unknown'

    const artist =
      type === 'Single'
        ? downloadObject.single?.trackAPI?.artist?.name ?? 'Unknown'
        : downloadObject.collection?.albumAPI?.artist?.name ?? 'Various Artists'

    return ok(res, {
      uuid: downloadObject.uuid,
      type,
      title,
      artist,
      bitrate,
      downloadDir,
      tracks: downloadObject.__type__ === 'Single' ? 1 : (downloadObject.collection?.tracks?.length ?? 0),
      downloadedPaths,
    })
  } catch (err) {
    console.error('[download]', err)
    return error(res, 500, 'Download failed.', err.message)
  }
}
