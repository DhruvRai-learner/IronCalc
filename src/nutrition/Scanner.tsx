import { useEffect, useRef, useState } from 'react'
import { isCode } from './lookup.ts'
type Detector = new () => { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
export function Scanner({ found, close }: { found: (code: string) => void; close: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [error, fail] = useState('')
  const callback = useRef(found)
  callback.current = found
  useEffect(() => {
    let stopped = false,
      stream: MediaStream | undefined,
      timer = 0
    const stop = () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
    async function scan() {
      try {
        const Detector = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector
        if (!Detector || !navigator.mediaDevices) throw Error()
        const detector = new Detector()
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (stopped || !ref.current) {
          stop()
          return
        }
        ref.current.srcObject = stream
        await ref.current.play()
        const read = async () => {
          if (stopped || !ref.current) return
          try {
            const hit = (await detector.detect(ref.current)).find((v) => isCode(v.rawValue))
            if (stopped) return
            if (hit) {
              stop()
              callback.current(hit.rawValue)
              return
            }
            timer = window.setTimeout(read, 250)
          } catch {
            if (!stopped) fail('Unable to scan. Type the code instead.')
            stop()
          }
        }
        await read()
      } catch {
        if (!stopped)
          fail('Camera scanning is unavailable here. Type the barcode or enter the label.')
        stop()
      }
    }
    void scan()
    return stop
  }, [])
  return (
    <div className="stack">
      {error ? (
        <p role="status">{error}</p>
      ) : (
        <>
          <video muted playsInline ref={ref} />
          <p>Center the barcode. Only the digits are used.</p>
        </>
      )}
      <button className="btn" onClick={close}>
        Close scanner
      </button>
    </div>
  )
}
