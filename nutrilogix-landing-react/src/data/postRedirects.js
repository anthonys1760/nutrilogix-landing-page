import { SITE_ORIGIN, escapeHtml } from '../seoHead.js'

/**
 * Retired blog slugs that should permanently point at the kept article.
 * Keys are removed URLs. Values are the canonical slug that stays published.
 * GitHub Pages cannot send HTTP 301, so prerender writes a 0-second meta
 * refresh plus canonical (Google treats that like a permanent redirect).
 * The client router still maps in-app visits to the kept slug.
 */
export const postRedirects = {
  'thermic-effect-of-food': 'thermic-effect-of-food-metabolism',
  'autophagy-fasting-cellular-cleanup-science': 'autophagy-fasting-cellular-cleanup-metabolism',
  'probiotics-vs-prebiotics-gut-health-science': 'probiotics-prebiotics-microbiome-complete-guide',
  'sleep-deprivation-hunger-hormones-weight-loss': 'sleep-and-nutrition',
  'the-end-of-manual-logging': 'hidden-cost-manual-logging',
  'science-of-hydration': 'hydration-metabolism-water-fat-loss',
}

export function retiredRedirectUrl(toSlug) {
  return `${SITE_ORIGIN}/blog/${toSlug}`
}

export function retiredRedirectHtml(title, toSlug) {
  const targetUrl = retiredRedirectUrl(toSlug)
  const safeTitle = escapeHtml(title)
  const safeUrl = escapeHtml(targetUrl)
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Redirecting to ${safeTitle}</title>
  <meta http-equiv="refresh" content="0; url=${safeUrl}">
  <link rel="canonical" href="${safeUrl}">
  <script>location.replace(${JSON.stringify(targetUrl)} + location.hash);</script>
</head>
<body>
  <p>This page has moved. <a href="${safeUrl}">${safeTitle}</a></p>
</body>
</html>
`
}

export function blogRedirectPath(pathname) {
  if (typeof pathname !== 'string') return null
  const match = pathname.match(/^\/blog\/([^/?#]+)\/?$/)
  if (!match) return null
  const target = postRedirects[match[1]]
  return target ? `/blog/${target}` : null
}
