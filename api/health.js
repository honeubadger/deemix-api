// api/health.js
// GET /api/health
//
// Verifies that the Deezer ARL is set and the client can authenticate.
// Returns auth status and user info (without exposing the token itself).

const { getDeezerClient } = require('../lib/deezer')
const { ok, error } = require('../lib/response')

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return error(res, 405, 'Method Not Allowed')

  const hasArl = Boolean(process.env.DEEZER_ARL)

  if (!hasArl) {
    return error(res, 503, 'DEEZER_ARL environment variable is not configured.')
  }

  try {
    const dz = await getDeezerClient()
    const user = dz.current_user

    return ok(res, {
      status: 'ok',
      authenticated: true,
      user: {
        id: user?.USER_ID,
        name: `${user?.BLOG_NAME ?? ''}`.trim() || 'unknown',
        email: user?.EMAIL,
        country: user?.USER_COUNTRY,
        plan: user?.OFFER_NAME,
      }
    })
  } catch (err) {
    console.error('[health]', err)
    return error(res, 503, 'Authentication failed.', err.message)
  }
}
