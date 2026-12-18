// This module is included only in the Android build. Android passes a dedicated
// message port to the packaged main frame after its document has loaded.
let sequence = 0
const pending = new Map()
const ready = new Promise((resolve) => {
  function attach(event) {
    if (event.data !== 'ironcalc-android-v1' || event.ports.length !== 1) return
    window.removeEventListener('message', attach)
    const port = event.ports[0]
    port.onmessage = (event) => {
      const reply = JSON.parse(event.data)
      const item = pending.get(reply.id)
      if (!item) return
      pending.delete(reply.id)
      clearTimeout(item.timeout)
      if (reply.error) item.reject(new Error(reply.error))
      else item.resolve(reply.value)
    }
    resolve(port)
  }
  window.addEventListener('message', attach)
})
async function call(type, params = {}) {
  let timer
  const port = await Promise.race([
    ready,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Android connection unavailable')), 6500)
    }),
  ]).finally(() => clearTimeout(timer))
  const id = ++sequence
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id)
      reject(new Error('Android response timed out'))
    }, 10000)
    pending.set(id, { resolve, reject, timeout })
    port.postMessage(JSON.stringify({ id, type, ...params }))
  })
}

// The app already controls camera permission, stream lifetime and local-first
// lookup. Only a center strip of grayscale pixels goes to the local ZXing reader.
export class LocalBarcodeDetector {
  constructor() {
    this.canvas = document.createElement('canvas')
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })
  }
  async detect(video) {
    const width = video.videoWidth, height = video.videoHeight
    if (video.readyState < 2 || !width || !height) return []
    const w = Math.min(1024, width)
    const h = Math.min(160, Math.floor(height * w / width))
    if (w < 80 || h < 8) return []
    const crop = h * width / w
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
    this.ctx.drawImage(video, 0, (height - crop) / 2, width, crop, 0, 0, w, h)
    const pixels = this.ctx.getImageData(0, 0, w, h).data
    const luma = new Uint8Array(w * h)
    for (let i = 0, j = 0; i < pixels.length; i += 4, j++) {
      luma[j] = (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) >> 2
    }
    let binary = ''
    for (let i = 0; i < luma.length; i += 8192) {
      binary += String.fromCharCode(...luma.subarray(i, i + 8192))
    }
    const rawValue = await call('scan', { w, h, pixels: btoa(binary) })
    return rawValue ? [{ rawValue }] : []
  }
}

let exporting = false
export async function saveText(text, name) {
  if (exporting) return
  exporting = true
  try {
    const bytes = new TextEncoder().encode(text)
    await call('begin', { name, size: bytes.length })
    // Send bounded messages, waiting for each write before producing another.
    for (let i = 0; i < bytes.length; i += 24576) {
      const data = btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
      await call('append', { data })
    }
    await call('save')
  } catch (error) {
    alert('Could not export this file. ' + error.message)
  } finally {
    exporting = false
  }
}

export const screenLock = {
  async request() {
    await call('keepAwake', { enabled: true })
    let released = false
    return {
      async release() {
        if (released) return
        released = true
        await call('keepAwake', { enabled: false }).catch(() => {})
      },
    }
  },
}

window.ironCalcBack = () => {
  const dialog = document.querySelector('dialog[open]')
  if (dialog) {
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    return true
  }
  const main = document.querySelector('nav[aria-label="Main"] button')
  if (main && !main.hasAttribute('aria-current')) {
    main.click()
    return true
  }
  return false
}

// Stop a scan if the app goes into the background. Reopening Scan requests a
// fresh stream instead of leaving the camera active behind another application.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  for (const video of document.querySelectorAll('dialog video')) {
    if (!video.srcObject) continue
    video.srcObject.getTracks().forEach((track) => track.stop())
    video.closest('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true }))
  }
})
