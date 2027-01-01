import type { Components } from 'streamdown'
import { defaultComponents } from 'streamdown'
import { isOwnPicture } from '@/utils/pictures'

const DefaultPicture = defaultComponents.img

/**
 * A picture in a model's reply.
 *
 * The browser asks for a picture as soon as it is shown, so text planted in a
 * document could make the model send the chat to another site in its address.
 * Only DARE's own pictures load; any other is a link that names its site.
 */
export const Picture: NonNullable<Components['img']> = (props) => {
  const { src, alt } = props
  if (typeof src !== 'string' || !src) return <>{alt}</>
  if (isOwnPicture(src)) return <DefaultPicture {...props} />
  const site = URL.canParse(src) ? new URL(src).hostname : src
  return (
    <a
      href={src}
      target='_blank'
      rel='noopener noreferrer'
      className='text-primary underline underline-offset-2'
    >
      {alt ? `${alt} (picture on ${site})` : `Picture on ${site}`}
    </a>
  )
}
