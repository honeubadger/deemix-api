// api/search.js
// GET /api/search?q=<query>&type=<track|album|artist|playlist>&limit=<n>
//
// Searches Deezer and returns matching results.
// type defaults to "track", limit defaults to 25 (max 100).

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

const VALID_TYPES = ['track', 'album', 'artist', 'playlist']

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const { q, type = 'track', limit: rawLimit = '25' } = req.query

  if (!q) return error(res, 400, 'Missing `q` query parameter.')

  if (!VALID_TYPES.includes(type)) {
    return error(res, 400, `Invalid \`type\`. Must be one of: ${VALID_TYPES.join(', ')}.`)
  }

  const limit = Math.min(Math.max(parseInt(rawLimit, 10) || 25, 1), 100)

  try {
    const dz = await getDeezerClient()
    const results = await dz.api.search(q, { type, limit })

    const data = results.data ?? []

    let mapped
    if (type === 'track') {
      mapped = data.map(t => ({
        id: t.id,
        title: t.title,
        artist: t.artist?.name,
        album: t.album?.title,
        duration: t.duration,
        preview: t.preview,
        link: t.link,
        cover: t.album?.cover_medium,
      }))
    } else if (type === 'album') {
      mapped = data.map(a => ({
        id: a.id,
        title: a.title,
        artist: a.artist?.name,
        trackCount: a.nb_tracks,
        releaseDate: a.release_date,
        link: a.link,
        cover: a.cover_medium,
      }))
    } else if (type === 'artist') {
      mapped = data.map(a => ({
        id: a.id,
        name: a.name,
        fans: a.nb_fan,
        link: a.link,
        picture: a.picture_medium,
      }))
    } else if (type === 'playlist') {
      mapped = data.map(p => ({
        id: p.id,
        title: p.title,
        creator: p.user?.name,
        trackCount: p.nb_tracks,
        link: p.link,
        cover: p.picture_medium,
      }))
    }

    return ok(res, {
      query: q,
      type,
      total: results.total ?? mapped.length,
      results: mapped,
    })
  } catch (err) {
    console.error('[search]', err)
    return error(res, 500, 'Search failed.', err.message)
  }
}
