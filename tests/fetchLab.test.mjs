import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_BODY_MIB, resolveLabUrl, runFetch } from '../src/lab/fetchLab.ts'

globalThis.location = new URL('https://course.example/lessons/')
globalThis.document = { baseURI: location.href }
const limit = MAX_BODY_MIB * 1024 * 1024

test('resolves lesson assets and public HTTPS URLs, rejects credentials and other schemes', () => {
  assert.equal(resolveLabUrl('./favicon.svg').href, 'https://course.example/lessons/favicon.svg')
  assert.equal(resolveLabUrl('https://example.com').origin, 'https://example.com')
  for (const input of ['', 'http://example.com', 'data:,text', 'file:///test', 'https://user@example.com']) {
    assert.equal(resolveLabUrl(input), null)
  }
})

test('accepts the exact decoded limit without sending credentials or referrer', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(limit)))
  const result = await runFetch(location, 'GET', 'default')
  assert.equal(result.bodySize, limit)
  const options = request.mock.calls[0].arguments[1]
  assert.equal(options.credentials, 'omit')
  assert.equal(options.referrerPolicy, 'no-referrer')
})

test('aborts on the first chunk over the limit without waiting for stream completion', async (t) => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(limit))
      controller.enqueue(new Uint8Array(1))
    },
  })
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(body))
  const result = await runFetch(location, 'GET', 'default')
  assert.equal(result.reason, 'too-large')
  assert.equal(request.mock.calls[0].arguments[1].signal.aborted, true)
  assert.equal(body.locked, false)
})

test('HEAD has no body even when Content-Length exceeds the limit', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { headers: { 'Content-Length': String(limit + 1) } }))
  const result = await runFetch(location, 'HEAD', 'no-store')
  assert.equal(result.bodySize, 0)
})
