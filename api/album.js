// api/album.js
// GET /api/album?id=<deezer_album_id>
//
// Returns album metadata and full tracklist.

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { id } = req.query
  if (!id) return error(res, 400, 'Missing `id` query parameter.')

  try {
    const dz = await getDeezerClient()
    const album = await dz.api.getAlbum(id)
    const tracks = await dz.api.getAlbumTracks(id)

    return ok(res, {
      album: {
        id: album.id,
        title: album.title,
        artist: album.artist?.name,
        releaseDate: album.release_date,
        genres: album.genres?.data?.map(g => g.name) ?? [],
        label: album.label,
        trackCount: album.nb_tracks,
        duration: album.duration,
        fans: album.fans,
        cover: album.cover_xl ?? album.cover_big,
        link: album.link,
        upc: album.upc,
        tracks: tracks.data?.map(t => ({
          id: t.id,
          title: t.title,
          artist: t.artist?.name,
          duration: t.duration,
          trackNumber: t.track_position,
          diskNumber: t.disk_number,
          isrc: t.isrc,
          preview: t.preview,
        })) ?? []
      }
    })
  } catch (err) {
    console.error('[album]', err)
    return error(res, 500, 'Failed to fetch album.', err.message)
  }
}
