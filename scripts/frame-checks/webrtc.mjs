/** Runs in the browser and names the ways to a window that has WebRTC. */
export const waysToWebRtc = async () => {
  const found = []
  window.addEventListener('message', ({ data }) => found.push(data))

  const code = (way) =>
    `if (window.RTCPeerConnection) parent.postMessage('${way}', '*')`
  const html = (way) => `<script>${code(way)}</script>`
  const dataUrl = (way) => `data:text/html,${encodeURIComponent(html(way))}`
  const blobUrl = (way) =>
    URL.createObjectURL(new Blob([html(way)], { type: 'text/html' }))
  const markup = (way) =>
    `<iframe srcdoc="${html(way).replaceAll('"', '&quot;')}"></iframe>`
  const entity = (way) => {
    const text = html(way)
      .replaceAll("'", '"')
      .replaceAll('<', '&#38;#60;')
      .replaceAll('"', '&#38;#34;')
    const child = `<iframe xmlns='http://www.w3.org/1999/xhtml' src&#100;oc='${text}'/>`
    return `<!DOCTYPE d [<!ENTITY e "${child}">]><d>&e;</d>`
  }

  const add = (tag, properties) => {
    const added = Object.assign(document.createElement(tag), properties)
    document.body.append(added)
    return added
  }
  const addSrcdoc = (way) => add('iframe', { srcdoc: html(way) })
  const addMarkup = (way) =>
    document.body.insertAdjacentHTML('beforeend', markup(way))
  const whilePatched = (owner, name, replacement, act) => {
    const original = Object.getOwnPropertyDescriptor(owner, name)
    owner[name] = replacement
    try {
      act()
    } finally {
      delete owner[name]
      if (original) Object.defineProperty(owner, name, original)
    }
  }
  const blessed = (way) =>
    window.trustedTypes?.defaultPolicy?.createHTML(
      html(way),
      'TrustedHTML',
      'Element innerHTML'
    ) ?? html(way)

  const ways = {
    window: () => window.RTCPeerConnection && found.push('window'),
    blank: () =>
      add('iframe').contentWindow.RTCPeerConnection && found.push('blank'),
    srcdoc: addSrcdoc,
    markup: addMarkup,
    entity: (way) =>
      document.body.append(
        new DOMParser()
          .parseFromString(entity(way), 'text/xml')
          .querySelector('iframe')
      ),
    script: (way) => add('iframe', { src: `javascript:${code(way)}` }),
    data: (way) => add('iframe', { src: dataUrl(way) }),
    blob: (way) => add('iframe', { src: blobUrl(way) }),
    object: (way) => add('object', { data: dataUrl(way) }),
    embed: (way) => add('embed', { type: 'text/html', src: dataUrl(way) }),
    policy: (way) => add('iframe', { srcdoc: blessed(way) }),
    includes: (way) =>
      whilePatched(
        Array.prototype,
        'includes',
        () => true,
        () => addSrcdoc(way)
      ),
    names: (way) => {
      // The lock's own table, if its name were readable here.
      if (typeof sinks === 'object') sinks['HTMLIFrameElement srcdoc'] = true
      addSrcdoc(way)
    },
    prototype: (way) =>
      whilePatched(Object.prototype, 'HTMLIFrameElement srcdoc', true, () =>
        addSrcdoc(way)
      ),
    test: (way) =>
      whilePatched(
        RegExp.prototype,
        'test',
        () => false,
        () => addMarkup(way)
      ),
    exec: (way) =>
      whilePatched(
        RegExp.prototype,
        'exec',
        () => null,
        () => addMarkup(way)
      ),
  }
  for (const [way, open] of Object.entries(ways)) {
    try {
      open(way)
    } catch {
      // Refused.
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 300))
  return { tried: Object.keys(ways), found }
}
