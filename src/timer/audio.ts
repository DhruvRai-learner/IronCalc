let context: AudioContext | undefined
export async function activate() {
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') await context.resume()
  } catch {
    /* Sound may be disabled by the device. */
  }
}
export function chime() {
  if (!context || context.state !== 'running') return false
  for (const [i, hz] of [660, 880].entries()) {
    const osc = context.createOscillator(),
      amp = context.createGain(),
      time = context.currentTime + i * 0.16
    osc.frequency.value = hz
    osc.connect(amp)
    amp.connect(context.destination)
    amp.gain.setValueAtTime(0.0001, time)
    amp.gain.exponentialRampToValueAtTime(0.22, time + 0.015)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.56)
    osc.start(time)
    osc.stop(time + 0.58)
  }
  return true
}
