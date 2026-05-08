// lib/deezer.js
// Shared Deezer client factory - reuses a single authenticated session per invocation.
// The ARL (Account Refresh Login) token is loaded from the DEEZER_ARL environment variable.

// deezer-js is the low-level Deezer API client bundled with deemix
const { Deezer } = require('deezer-js')

let _dz = null

/**
 * Returns an authenticated Deezer client.
 * Vercel functions are stateless, so we re-login once per cold start.
 */
async function getDeezerClient() {
  if (_dz && _dz.logged_in) return _dz

  const arl = process.env.DEEZER_ARL
  if (!arl) {
    throw new Error('DEEZER_ARL environment variable is not set.')
  }

  const dz = new Deezer()
  await dz.login_via_arl(arl)

  if (!dz.logged_in) {
    throw new Error('Failed to log in to Deezer. Check your DEEZER_ARL token.')
  }

  _dz = dz
  return dz
}

module.exports = { getDeezerClient }
