import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { generatedPosts } from '../src/data/generatedPosts.js'
import { postRedirects, retiredRedirectHtml, retiredRedirectUrl } from '../src/data/postRedirects.js'
import { legacyHashToPath } from '../src/legacyHash.js'
import { canonicalUrl, extractBlogPosting, toCanonicalPath } from '../src/seoHead.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

test('legacy hash routes map to path URLs', () => {
  assert.equal(legacyHashToPath('#/'), '/')
  assert.equal(legacyHashToPath('#/blog'), '/blog')
  assert.equal(legacyHashToPath('#/privacy'), '/privacy')
  assert.equal(legacyHashToPath('#/terms'), '/terms')
  assert.equal(legacyHashToPath('#/blog/sleep-and-nutrition'), '/blog/sleep-and-nutrition')
  assert.equal(legacyHashToPath('#/blog/sleep-and-nutrition/'), '/blog/sleep-and-nutrition')
  assert.equal(legacyHashToPath('#/privacy?ref=old'), '/privacy?ref=old')
})

test('in-page anchors are not treated as legacy routes', () => {
  assert.equal(legacyHashToPath('#features'), null)
  assert.equal(legacyHashToPath('#signup'), null)
  assert.equal(legacyHashToPath('#how-it-works'), null)
  assert.equal(legacyHashToPath(''), null)
  assert.equal(legacyHashToPath(null), null)
  assert.equal(legacyHashToPath('#/'), '/')
})

test('every published post hash redirects to its path', () => {
  const src = readFileSync(join(root, 'src/pages/BlogPost.jsx'), 'utf8')
  const blogIndex = readFileSync(join(root, 'src/pages/Blog.jsx'), 'utf8')
  const hardcoded = [...src.matchAll(/slug === '([^']+)'/g)].map((match) => match[1])
  const slugs = [...generatedPosts.map((post) => post.slug), ...hardcoded]
  const published = new Set(slugs)
  assert.ok(slugs.length >= 70)
  for (const slug of slugs) {
    assert.equal(legacyHashToPath(`#/blog/${slug}`), `/blog/${slug}`)
    assert.equal(canonicalUrl(`/blog/${slug}/`), `https://nutrilogix-ai.com/blog/${slug}`)
    assert.equal(postRedirects[slug], undefined)
  }
  for (const [fromSlug, toSlug] of Object.entries(postRedirects)) {
    assert.equal(published.has(fromSlug), false)
    assert.equal(published.has(toSlug), true)
    assert.equal(legacyHashToPath(`#/blog/${fromSlug}`), `/blog/${toSlug}`)
    assert.equal(legacyHashToPath(`#/blog/${fromSlug}/`), `/blog/${toSlug}`)
    const retiredHref = new RegExp(`/blog/${fromSlug}(?![a-z0-9-])`)
    assert.equal(retiredHref.test(src), false)
    assert.equal(retiredHref.test(blogIndex), false)
    const bodies = JSON.stringify(generatedPosts)
    assert.equal(retiredHref.test(bodies), false)
    assert.equal(bodies.includes(`#/blog/${fromSlug}`), false)
  }
  assert.equal(
    legacyHashToPath('#/blog/the-end-of-manual-logging?ref=old'),
    '/blog/hidden-cost-manual-logging?ref=old'
  )
  assert.equal(JSON.stringify(generatedPosts).includes('href=\\"#/blog/'), false)
  assert.equal(JSON.stringify(generatedPosts).includes('#/blog/'), false)
})

test('retired slug redirects are static 0-second refresh pages without noindex', () => {
  const expected = {
    'thermic-effect-of-food': 'thermic-effect-of-food-metabolism',
    'autophagy-fasting-cellular-cleanup-science': 'autophagy-fasting-cellular-cleanup-metabolism',
    'probiotics-vs-prebiotics-gut-health-science': 'probiotics-prebiotics-microbiome-complete-guide',
    'sleep-deprivation-hunger-hormones-weight-loss': 'sleep-and-nutrition',
    'the-end-of-manual-logging': 'hidden-cost-manual-logging',
    'science-of-hydration': 'hydration-metabolism-water-fat-loss',
  }
  assert.deepEqual(postRedirects, expected)
  const html = retiredRedirectHtml('Kept Title', 'kept-slug')
  const target = retiredRedirectUrl('kept-slug')
  assert.equal(target, 'https://nutrilogix-ai.com/blog/kept-slug')
  assert.match(html, /<meta http-equiv="refresh" content="0; url=https:\/\/nutrilogix-ai.com\/blog\/kept-slug">/)
  assert.match(html, /<link rel="canonical" href="https:\/\/nutrilogix-ai.com\/blog\/kept-slug">/)
  assert.match(html, /location\.replace\("https:\/\/nutrilogix-ai.com\/blog\/kept-slug" \+ location\.hash\)/)
  assert.match(html, /<a href="https:\/\/nutrilogix-ai.com\/blog\/kept-slug">Kept Title<\/a>/)
  assert.equal(/noindex/i.test(html), false)
  assert.equal(html.includes('<div id="root">'), false)
})

test('canonical paths drop trailing slashes except the homepage', () => {
  assert.equal(toCanonicalPath('/'), '/')
  assert.equal(toCanonicalPath('/blog/'), '/blog')
  assert.equal(toCanonicalPath('/blog/foo/'), '/blog/foo')
  assert.equal(canonicalUrl('/'), 'https://nutrilogix-ai.com/')
})

test('extractBlogPosting reads article JSON-LD and ignores the site graph', () => {
  const html = `
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Nutrilogix"}]}</script>
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"BlogPosting","headline":"Hello","datePublished":"2026-03-31","author":{"@type":"Person","name":"Anthony Smith"}}</script>
  `
  const posting = extractBlogPosting(html)
  assert.equal(posting.headline, 'Hello')
  assert.equal(posting.datePublished, '2026-03-31')
  assert.equal(posting.author.name, 'Anthony Smith')
})
