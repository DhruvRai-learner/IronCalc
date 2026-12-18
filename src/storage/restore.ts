import { commit, get } from '../state/store.ts'
import { decode, encode } from '../backup/format.ts'
import type { Library } from '../domain/model.ts'
export async function restore(db: Library, revision: number, after: () => void) {
  if (revision !== get().revision)
    throw Error('History changed during review. Reopen the backup to refresh the preview.')
  return commit(decode(encode(db)), after)
}
