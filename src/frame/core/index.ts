import { bars } from './bars'
import { cards } from './cards'
import { element } from './element'
import frameCss from './frame.css?inline'
import { watchHeight } from './height'
import { keepLinksInside } from './links'
import listsCss from './lists.css?inline'
import { tell } from './messages'
import pageCss from './page.css?inline'
import { answerPictureRequests } from './picture'
import { fail, waitFor, watchRun } from './run'
import { followTheme, onTheme, token } from './theme'
import { timeline } from './timeline'

declare global {
  interface Window {
    bars: typeof bars
    cards: typeof cards
    timeline: typeof timeline
  }
}

document.head.append(
  element('style', { textContent: frameCss + listsCss + pageCss })
)

window.dareFrame = { token, onTheme, waitFor, fail, tell }
Object.assign(window, { bars, cards, timeline })

watchRun()
watchHeight()
followTheme()
answerPictureRequests()
keepLinksInside()
