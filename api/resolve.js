// api/resolve.js
// GET /api/resolve?url=<link>&bitrate=<1|3|9>
//
// Resolves a Deezer or Spotify URL into a structured download object
// (metadata only – no files written to disk).
// Useful to preview what will be downloaded before calling /api/download.

const { generateDownloadObject } = require('deemix')
const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { url, bitrate: rawBitrate = '1' } = req.query
  if (!url) return error(res, 400, 'Missing `url` query parameter.')

  const bitrate = Number(rawBitrate)

  try {
    const dz = await getDeezerClient()
    const downloadObject = await generateDownloadObject(dz, url, bitrate)

    if (!downloadObject) {
      return error(res, 422, 'Could not resolve the provided URL.')
    }

    const type = downloadObject.__type__

    let summary
    if (type === 'Single') {
      const t = downloadObject.single?.trackAPI
      summary = {
        type: 'track',
        id: t?.id,
        title: t?.title,
        artist: t?.artist?.name,
        album: t?.album?.title,
        duration: t?.duration,
        isrc: t?.isrc,
        bitrate,
      }
    } else {
      const col = downloadObject.collection
      summary = {
        type: col?.playlistAPI ? 'playlist' : 'album',
        id: col?.playlistAPI?.id ?? col?.albumAPI?.id,
        title: col?.playlistAPI?.title ?? col?.albumAPI?.title,
        artist: col?.albumAPI?.artist?.name ?? 'Various Artists',
        trackCount: col?.tracks?.length ?? 0,
        bitrate,
        tracks: (col?.tracks ?? []).map(t => ({
          id: t.id,
          title: t.title,
          artist: t.artist?.name,
          duration: t.duration,
        }))
      }
    }

    return ok(res, { resolved: summary })
  } catch (err) {
    console.error('[resolve]', err)
    return error(res, 500, 'Resolution failed.', err.message)
  }
}
