import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ResponseError } from '@api'
import { wallImagesApi } from '@/api/client'
import { readWithProgress, useWallImageData, useWallImageOriginal } from './useWallImageBlob'

vi.mock('@/api/client', () => ({
  wallImagesApi: { getWallImageData: vi.fn(), getWallImageOriginalRaw: vi.fn() },
}))

const getData = vi.mocked(wallImagesApi.getWallImageData)
const getOriginalRaw = vi.mocked(wallImagesApi.getWallImageOriginalRaw)

const streamOf = (...chunks: number[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((size) => controller.enqueue(new Uint8Array(size)))
      controller.close()
    },
  })

describe('readWithProgress', () => {
  it('reports increasing whole percents up to 100 and returns every byte', async () => {
    const response = new Response(streamOf(10, 15, 25, 50), {
      headers: { 'Content-Length': '100' },
    })
    const percents: number[] = []
    const blob = await readWithProgress(response, (p) => percents.push(p))
    expect(percents).toEqual([10, 25, 50, 100])
    expect(blob.size).toBe(100)
  })

  it('reports nothing without Content-Length and still returns the blob', async () => {
    const onProgress = vi.fn()
    const blob = await readWithProgress(new Response(streamOf(30, 20)), onProgress)
    expect(onProgress).not.toHaveBeenCalled()
    expect(blob.size).toBe(50)
  })
})

describe('the viewers: display copy, then the original', () => {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      children,
    )
  const useBoth = () => {
    const display = useWallImageData(1)
    const original = useWallImageOriginal(1, { enabled: display.isSuccess })
    return { display, original }
  }

  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 4, height: 3, close: () => {} }),
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("doesn't request the original until the display copy has loaded", async () => {
    let finishData: (file: File) => void = () => {}
    getData.mockReturnValue(new Promise((resolve) => (finishData = resolve)))
    getOriginalRaw.mockResolvedValue({ raw: new Response('full') } as never)

    const { result } = renderHook(useBoth, { wrapper })
    await waitFor(() => expect(getData).toHaveBeenCalled())
    expect(getOriginalRaw).not.toHaveBeenCalled()

    finishData(new File(['display'], 'wall.jpg'))
    await waitFor(() => expect(result.current.original.data).toBeInstanceOf(Blob))
  })

  it('gives null, not an error, when the wall has no original (404)', async () => {
    getData.mockResolvedValue(new File(['display'], 'wall.jpg'))
    getOriginalRaw.mockRejectedValue(new ResponseError(new Response(null, { status: 404 })))

    const { result } = renderHook(useBoth, { wrapper })
    await waitFor(() => expect(result.current.original.isSuccess).toBe(true))
    expect(result.current.original.data).toBeNull()
  })
})
