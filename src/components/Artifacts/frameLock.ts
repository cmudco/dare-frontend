const inAttribute = (html: string) =>
  html.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/**
 * A document can leave for an address without a lock. Only the policy of the
 * document around it can stop that, so ours lies in a shell with that policy.
 */
export const inShell = (html: string) => `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="frame-src 'none'">
<style>
  html, body { height: 100%; margin: 0 }
  iframe { display: block; width: 100%; height: 100%; border: 0 }
</style>
<iframe sandbox="allow-scripts" srcdoc="${inAttribute(html)}"></iframe>`

/** What the locked document may load and run. */
export const framePolicy = (folder: string) =>
  [
    "default-src 'none'",
    `script-src 'unsafe-inline' ${folder}/`,
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'font-src data:',
    "form-action 'none'",
    "base-uri 'none'",
    "require-trusted-types-for 'script'",
    'trusted-types default',
  ].join('; ')

/** No policy covers WebRTC, so it goes, with every way to get it back. */
export const LOCK_SCRIPT = `{ // The page can read names outside a block.
  delete window.RTCPeerConnection
  delete window.webkitRTCPeerConnection
  // Could build a child frame's srcdoc from a computed name.
  delete window.XSLTProcessor

  // Calls that take HTML in one piece; in pieces, srcdoc could pass unseen.
  const sinks = {
    __proto__: null, // The page can add to Object.prototype.
    'Element innerHTML': true,
    'Element outerHTML': true,
    'Element insertAdjacentHTML': true,
    'ShadowRoot innerHTML': true,
    'Range createContextualFragment': true,
    'DOMParser parseFromString': true,
  }
  const unsafe = /srcdoc|<!entity/i
  unsafe.exec = RegExp.prototype.exec // The page can replace the prototype's.

  window.trustedTypes?.createPolicy('default', {
    createHTML: (html, type, sink) =>
      sinks[sink] && !unsafe.exec(html) ? html : null,
    // A javascript: address could replace the document, policy and all.
    createScript: (code, type, sink) =>
      sink === 'Location href' ? null : code,
    createScriptURL: (url) => url,
  })
  // Through it the page could call the policy and name any sink.
  delete window.trustedTypes
}`

/** The parser asks no Trusted Types policy, so a page is changed up front. */
export const withoutSrcdoc = (html: string) => html.replace(/srcdoc/gi, '$&_')
