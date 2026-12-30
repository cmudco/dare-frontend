/** Red, green and blue of colors on each other, however they are written. */
export const paintedColor = (...layers: string[]): number[] => {
  const context = new OffscreenCanvas(1, 1).getContext('2d')!
  for (const layer of layers) {
    context.fillStyle = layer
    context.fillRect(0, 0, 1, 1)
  }
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
  return [red, green, blue]
}
