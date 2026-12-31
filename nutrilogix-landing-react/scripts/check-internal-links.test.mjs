import assert from 'node:assert/strict'
import test from 'node:test'
import { listPublishedPosts } from '../src/posts.js'
import { unpublishedBlogLinkTargets } from './check-internal-links.mjs'

test('unpublishedBlogLinkTargets ignores published slugs and pagination', () => {
  const published = new Set(['alpha', 'beta'])
  const html = `
    <a href="/blog">Blog</a>
    <a href="/blog/page/2">Next</a>
    <a href="/blog/alpha">Alpha</a>
    <a href="/blog/future-dated-post">Future</a>
    <a href="/blog/beta">Beta again</a>
    <a href="/blog/future-dated-post">Future again</a>
  `
  assert.deepEqual(unpublishedBlogLinkTargets(html, published), ['future-dated-post'])
})


test('why-people-quit-calorie-tracking is unpublished until Jan 7, 2027', () => {
  const before = new Date('2027-01-06T18:00:00.000Z')
  const onDay = new Date('2027-01-07T17:00:00.000Z')
  const beforeSlugs = new Set(listPublishedPosts(before).map((post) => post.slug))
  const onDaySlugs = new Set(listPublishedPosts(onDay).map((post) => post.slug))
  const html = '<a href="/blog/why-people-quit-calorie-tracking">Why people quit calorie tracking</a>'

  assert.deepEqual(unpublishedBlogLinkTargets(html, beforeSlugs), ['why-people-quit-calorie-tracking'])
  assert.deepEqual(unpublishedBlogLinkTargets(html, onDaySlugs), [])
  assert.equal(beforeSlugs.has('why-people-quit-calorie-tracking'), false)
  assert.ok(onDaySlugs.has('why-people-quit-calorie-tracking'))
})

test('holiday-party-logging is allowed once its publish day arrives', () => {
  const before = new Date('2026-11-16T18:00:00.000Z')
  const onDay = new Date('2026-11-19T17:00:00.000Z')
  const beforeSlugs = new Set(listPublishedPosts(before).map((post) => post.slug))
  const onDaySlugs = new Set(listPublishedPosts(onDay).map((post) => post.slug))
  const html = '<a href="/blog/holiday-party-logging">Holiday party logging</a>'

  assert.deepEqual(unpublishedBlogLinkTargets(html, beforeSlugs), ['holiday-party-logging'])
  assert.deepEqual(unpublishedBlogLinkTargets(html, onDaySlugs), [])
  assert.ok(onDaySlugs.has('holiday-party-logging'))
})
