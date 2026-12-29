import { test } from 'node:test'
import assert from 'node:assert/strict'
import { identify } from '../lib/account'
import { firebaseConfig } from '../lib/firebase-config'

test('provider-verified subjects, expiry and revocation gate account access', async (t) => {
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    sub: 'fixture',
    aud: firebaseConfig.projectId,
    iss: 'https://securetoken.google.com/' + firebaseConfig.projectId,
    exp: now + 600,
    auth_time: now - 30,
  }
  const account = { localId: 'fixture', disabled: false, validSince: now - 60 }
  t.mock.method(globalThis, 'fetch', async () => Response.json({ users: [account] }))
  const lookup = (edits: Partial<typeof claims> = {}) => {
    const encoded = Buffer.from(JSON.stringify({ ...claims, ...edits })).toString('base64url')
    return identify(
      new Request('http://localhost/api/sync', {
        headers: { authorization: 'Bearer e30.' + encoded + '.fixture' },
      }),
    )
  }
  assert.ok('cookie' in (await lookup()))
  for (const edits of [
    { sub: 'other' },
    { aud: 'other' },
    { iss: 'other' },
    { exp: now - 1 },
    { auth_time: now - 120 },
  ]) {
    const denied = await lookup(edits)
    assert.ok(denied instanceof Response)
    assert.equal(denied.status, 401)
    assert.match(denied.headers.get('cache-control') || '', /no-store/)
  }
  account.disabled = true
  const disabled = await lookup()
  assert.ok(disabled instanceof Response && disabled.status === 401)
})
