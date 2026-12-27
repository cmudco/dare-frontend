import { bars } from './bars'
import { element } from './element'
import frameCss from './frame.css?inline'
import { watchHeight } from './height'
import { keepLinksInside } from './links'
import { tell } from './messages'
import pageCss from './page.css?inline'
import { answerPictureRequests } from './picture'
import { fail, waitFor, watchRun } from './run'
import { followTheme, onTheme, token } from './theme'

declare global {
  interface Window {
    bars: typeof bars
  }
}

document.head.append(element('style', { textContent: frameCss + pageCss }))

window.dareFrame = { token, onTheme, waitFor, fail, tell }
window.bars = bars

watchRun()
watchHeight()
followTheme()
answerPictureRequests()
keepLinksInside()
