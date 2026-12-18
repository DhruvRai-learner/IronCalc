import { empty, type Library } from '../domain/model.ts'
type Stored = { revision: number; data: Library }
let connection: Promise<IDBDatabase> | undefined
function open() {
  return (connection ??= new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open('ironcalc-offline', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('user')
    req.onsuccess = () => {
      req.result.onversionchange = () => {
        req.result.close()
        connection = undefined
      }
      ok(req.result)
    }
    req.onerror = () => {
      connection = undefined
      fail(req.error)
    }
  }))
}
export async function read() {
  const db = await open()
  return new Promise<Stored>((ok, fail) => {
    const req = db.transaction('user').objectStore('user').get('log')
    req.onsuccess = () => {
      const stored = req.result
      ok(
        stored
          ? { ...stored, data: { ...empty(), ...stored.data } }
          : { revision: 0, data: empty() },
      )
    }
    req.onerror = () => fail(req.error)
  })
}
export async function write(data: Library, revision: number) {
  const db = await open()
  return new Promise<number>((ok, fail) => {
    const tx = db.transaction('user', 'readwrite')
    const store = tx.objectStore('user')
    let conflict = false
    const req = store.get('log')
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) !== revision) {
        conflict = true
        tx.abort()
        return
      }
      store.put({ data, revision: revision + 1 }, 'log')
    }
    tx.oncomplete = () => ok(revision + 1)
    tx.onabort = () =>
      fail(
        Error(
          conflict
            ? 'History changed in another window. Reload before saving.'
            : 'Storage unavailable. Free space and retry.',
        ),
      )
  })
}
