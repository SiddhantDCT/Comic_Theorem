if (
  !process.env.TEST_READER ||
  !['127.0.0.1', 'localhost'].includes(new URL(process.env.DATABASE_URL).hostname) ||
  !process.argv.includes('127.0.0.1')
)
  throw Error('Loopback test server required')
const original = global.fetch
global.fetch = async (input, init) => {
  const url = new URL(input.url || input)
  if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname === '/v1/accounts:lookup') {
    const token = JSON.parse(init.body).idToken
    if (token.endsWith('.' + process.env.TEST_READER))
      return Response.json({ users: [{ localId: process.env.TEST_READER, displayName: 'Test reader' }] })
    return new Response(null, { status: 400 })
  }
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') throw Error('External network disabled')
  return original(input, init)
}
