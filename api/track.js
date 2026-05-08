// api/track.js
// GET /api/track?id=<deezer_track_id>
//
// Returns metadata for a single Deezer track.

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { id } = req.query
  if (!id) return error(res, 400, 'Missing `id` query parameter.')

  try {
    const dz = await getDeezerClient()
    const track = await dz.api.getTrack(id)

    return ok(res, {
      track: {
        id: track.id,
        title: track.title,
        artist: track.artist?.name,
        album: track.album?.title,
        duration: track.duration,
        trackNumber: track.track_position,
        diskNumber: track.disk_number,
        releaseDate: track.release_date,
        bpm: track.bpm,
        gain: track.gain,
        preview: track.preview,
        link: track.link,
        isrc: track.isrc,
        cover: track.album?.cover_xl ?? track.album?.cover_big,
      }
    })
  } catch (err) {
    console.error('[track]', err)
    return error(res, 500, 'Failed to fetch track.', err.message)
  }
}
