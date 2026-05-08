// api/artist.js
// GET /api/artist?id=<deezer_artist_id>&topTracks=<true|false>
//
// Returns artist metadata. Pass topTracks=true to include top 25 tracks.

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { id, topTracks = 'false' } = req.query
  if (!id) return error(res, 400, 'Missing `id` query parameter.')

  try {
    const dz = await getDeezerClient()
    const artist = await dz.api.getArtist(id)

    const result = {
      id: artist.id,
      name: artist.name,
      fans: artist.nb_fan,
      albums: artist.nb_album,
      link: artist.link,
      picture: artist.picture_xl ?? artist.picture_big,
    }

    if (topTracks === 'true') {
      const top = await dz.api.getArtistTopTracks(id)
      result.topTracks = (top.data ?? []).map(t => ({
        id: t.id,
        title: t.title,
        album: t.album?.title,
        duration: t.duration,
        position: t.position,
        preview: t.preview,
        link: t.link,
      }))
    }

    return ok(res, { artist: result })
  } catch (err) {
    console.error('[artist]', err)
    return error(res, 500, 'Failed to fetch artist.', err.message)
  }
}
