import { useCallback } from 'react'

type BlobImageProps = {
  blob: Blob
  // Drawn on top, same box: the photo underneath shows until this one has decoded, so there is no flash.
  fullBlob?: Blob | undefined
  width: number
  height: number
}

// The photo inside an <svg>, from a downloaded Blob.
export function BlobImage({ blob, fullBlob, width, height }: BlobImageProps) {
  // The ref owns the object URL: created when the blob is shown, revoked after. Memoized, so a re-render
  // doesn't reload (and re-decode) the photo.
  const ref = useCallback(
    (image: SVGImageElement | null) => {
      if (!image) return
      const url = URL.createObjectURL(blob)
      image.setAttribute('href', url)
      return () => URL.revokeObjectURL(url)
    },
    [blob],
  )
  return (
    <>
      <image width={width} height={height} ref={ref} />
      {fullBlob ? <BlobImage blob={fullBlob} width={width} height={height} /> : null}
    </>
  )
}
