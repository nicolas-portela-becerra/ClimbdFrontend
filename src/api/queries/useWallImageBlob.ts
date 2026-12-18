import { useQuery } from '@tanstack/react-query'
import { ResponseError } from '@api'
import { wallImagesApi } from '@/api/client'
import { qk } from '@/api/keys'

// The image endpoints need the Bearer token, so <img src> can't load them: the bytes are fetched
// through the authenticated client and cached as a Blob (see docs/auth.md).
// uploadedDate versions the URL (?v=): the browser may then cache the response as immutable, and a new
// photo gets a new query key.
export function useWallImageThumbnail(wallImageId: number, uploadedDate?: Date) {
  const v = uploadedDate ? Math.floor(uploadedDate.getTime() / 1000) : undefined
  return useQuery({
    queryKey: qk.walls.thumbnail(wallImageId, v),
    queryFn: ({ signal }) =>
      wallImagesApi.getWallImageThumbnail(
        { wallImageId, ...(v === undefined ? {} : { v }) },
        { signal },
      ),
    staleTime: Infinity,
  })
}

// The display copy comes with its pixel size (decoded once), which the holds overlay needs.
// shortcut: not versioned, because the viewers and the boulder editor only have the wall id (a different
// key would download it twice); the server revalidates it with an ETag. Version it once boulders carry
// the wall's uploadedDate.
export function useWallImageData(wallImageId: number, enabled = true) {
  return useQuery({
    queryKey: qk.walls.data(wallImageId),
    queryFn: async ({ signal }) => {
      const blob = await wallImagesApi.getWallImageData({ wallImageId }, { signal })
      const bitmap = await createImageBitmap(blob)
      const { width, height } = bitmap
      bitmap.close()
      return { blob, width, height }
    },
    enabled,
    staleTime: Infinity,
  })
}

type OriginalOptions = { enabled?: boolean; onProgress?: (percent: number) => void }

// The full-resolution photo, or null when the wall has none (404). Never decoded here: a 48 MP bitmap
// takes ~190 MB on a phone, and the size is already known (display copy or widthPx/heightPx).
export function useWallImageOriginal(
  wallImageId: number,
  { enabled = true, onProgress }: OriginalOptions = {},
) {
  return useQuery({
    queryKey: qk.walls.original(wallImageId),
    queryFn: async ({ signal }) => {
      try {
        // signal: leaving the screen stops the download.
        const response = await wallImagesApi.getWallImageOriginalRaw({ wallImageId }, { signal })
        return await readWithProgress(response.raw, onProgress)
      } catch (error) {
        if (error instanceof ResponseError && error.response.status === 404) return null
        throw error
      }
    },
    enabled,
    staleTime: Infinity,
    retry: 1,
  })
}

// Reads the body while reporting whole percents. Without a trustworthy total (no Content-Length, or a
// Content-Encoding that makes it the compressed size) it reports nothing, so no made-up number is shown.
export async function readWithProgress(
  response: Response,
  onProgress?: (percent: number) => void,
): Promise<Blob> {
  const total = Number(response.headers.get('Content-Length'))
  if (!onProgress || !response.body || !total || response.headers.has('Content-Encoding')) {
    return response.blob()
  }
  const reader = response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  let shown = -1
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.length
    const percent = Math.min(100, Math.floor((received * 100) / total))
    if (percent !== shown) {
      shown = percent
      onProgress(percent)
    }
  }
  return new Blob(chunks, { type: 'image/jpeg' })
}
