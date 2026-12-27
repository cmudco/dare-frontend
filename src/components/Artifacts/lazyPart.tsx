import { lazy, type ComponentType } from 'react'

const failedParts = new Set<() => void>()

/** `lazy` keeps a failure for good, so each part that failed starts anew. */
export const forgetFailures = () => {
  failedParts.forEach((startAnew) => startAnew())
  failedParts.clear()
}

/** A component that is loaded when it is shown. See `PartBoundary`. */
export const lazyPart = <Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>
) => {
  const create = () =>
    lazy(async () => {
      try {
        return await load()
      } catch (error) {
        failedParts.add(() => {
          Part = create()
        })
        throw error
      }
    }) as unknown as ComponentType<Props>
  let Part = create()
  return (props: Props) => <Part {...props} />
}
