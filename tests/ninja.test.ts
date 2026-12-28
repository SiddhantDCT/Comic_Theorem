import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Ninja } from '../components/ninja'

test('the loading scene announces a single status before hydration', () => {
  const html = renderToStaticMarkup(createElement(Ninja, { label: 'Loading preview' }))
  assert.equal(html.match(/role="status"/g)?.length, 1)
  assert.ok(html.includes('Loading preview'))
  assert.match(html, /class="ninja-stage" aria-hidden="true"/)
})
test('small decorative runners do not add duplicate status announcements', () => {
  const html = renderToStaticMarkup(createElement(Ninja, { size: 'icon' }))
  assert.ok(!html.includes('role="status"'))
  assert.ok(!html.includes('ninja-city'))
  assert.ok(!html.includes('Loading'))
})
