// api/playlist.js
// GET /api/playlist?id=<deezer_playlist_id>
//
// Returns playlist metadata and full tracklist.

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { id } = req.query
  if (!id) return error(res, 400, 'Missing `id` query parameter.')

  try {
    const dz = await getDeezerClient()
    const playlist = await dz.api.getPlaylist(id)
    const tracks = await dz.api.getPlaylistTracks(id)

    return ok(res, {
      playlist: {
        id: playlist.id,
        title: playlist.title,
        description: playlist.description,
        creator: playlist.creator?.name,
        isPublic: playlist.public,
        trackCount: playlist.nb_tracks,
        duration: playlist.duration,
        fans: playlist.fans,
        cover: playlist.picture_xl ?? playlist.picture_big,
        link: playlist.link,
        tracks: tracks.data?.map((t, i) => ({
          position: i + 1,
          id: t.id,
          title: t.title,
          artist: t.artist?.name,
          album: t.album?.title,
          duration: t.duration,
          isrc: t.isrc,
          preview: t.preview,
          addedAt: t.time_add,
        })) ?? []
      }
    })
  } catch (err) {
    console.error('[playlist]', err)
    return error(res, 500, 'Failed to fetch playlist.', err.message)
  }
}
