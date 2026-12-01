import { doc, getDoc, getDocs } from 'firebase/firestore'
import type { CollectionReference, Query, QueryDocumentSnapshot } from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import { auth } from '../config/firebase'
import { InvalidDocumentError, validId } from './documents'

export class DataServiceError extends Error {
  readonly code: string
  readonly cause: unknown

  constructor(code: string, cause?: unknown) {
    super(code)
    this.code = code
    this.cause = cause
    this.name = 'DataServiceError'
  }
}

export async function runDataOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof DataServiceError) throw error
    if (error instanceof InvalidDocumentError) throw new DataServiceError('invalid-document', error)
    if (error instanceof FirebaseError) throw new DataServiceError(error.code, error)
    throw new DataServiceError('unexpected', error)
  }
}

export function documentRef(collection: CollectionReference, id: string) {
  if (!validId(id)) throw new DataServiceError('invalid-id')
  return doc(collection, id)
}

export function requireUser(uid?: string) {
  const user = auth.currentUser
  if (!user) throw new DataServiceError('unauthenticated')
  if (uid !== undefined && uid !== user.uid) throw new DataServiceError('permission-denied')
  return user
}

type ReadDocument<T> = (id: string, value: unknown) => T

export function decodeSnapshot<T>(snapshot: QueryDocumentSnapshot, read: ReadDocument<T>): T {
  return read(snapshot.id, snapshot.data({ serverTimestamps: 'estimate' }))
}

export async function readOne<T>(
  collection: CollectionReference,
  id: string,
  read: ReadDocument<T>,
) {
  const snapshot = await getDoc(documentRef(collection, id))
  return snapshot.exists() ? decodeSnapshot(snapshot, read) : null
}

export async function readMany<T>(query: Query, read: ReadDocument<T>) {
  const snapshot = await getDocs(query)
  return snapshot.docs.map((entry) => decodeSnapshot(entry, read))
}
