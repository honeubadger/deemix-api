// lib/response.js
// Tiny helpers for consistent JSON responses.

function ok(res, data) {
  res.status(200).json({ success: true, ...data })
}

function error(res, status, message, details = undefined) {
  const body = { success: false, error: message }
  if (details !== undefined) body.details = details
  res.status(status).json(body)
}

module.exports = { ok, error }
