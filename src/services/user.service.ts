import { collection, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../config/firebase'
import { DEFAULT_USER_ROLE } from '../constants/roles'
import { email, photo, readUser, text } from '../data/documents'
import {
  DataServiceError,
  documentRef,
  readOne,
  requireUser,
  runDataOperation,
} from '../data/firestore'
import type { UpdateUserProfileInput } from '../types'

const users = () => collection(db, 'users')

export const getUserProfile = (uid: string) =>
  runDataOperation(() => {
    requireUser(uid)
    return readOne(users(), uid, readUser)
  })

export function createCustomerProfile(displayName: string, photoURL: string | null = null) {
  return runDataOperation(async () => {
    const user = requireUser()
    const address = user.email
    if (!email(address) || !text(displayName) || !photo(photoURL))
      throw new DataServiceError('invalid-profile')
    const reference = documentRef(users(), user.uid)
    await runTransaction(db, async (transaction) => {
      if ((await transaction.get(reference)).exists()) return
      transaction.set(reference, {
        email: address,
        displayName,
        photoURL,
        role: DEFAULT_USER_ROLE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    })
  })
}

export function updateUserProfile(input: UpdateUserProfileInput) {
  return runDataOperation(async () => {
    const { uid } = requireUser()
    const { displayName, photoURL } = input
    if (
      (displayName !== undefined && !text(displayName)) ||
      (photoURL !== undefined && !photo(photoURL))
    )
      throw new DataServiceError('invalid-profile')
    if (displayName === undefined && photoURL === undefined) return
    await updateDoc(documentRef(users(), uid), {
      ...(displayName === undefined ? {} : { displayName }),
      ...(photoURL === undefined ? {} : { photoURL }),
      updatedAt: serverTimestamp(),
    })
  })
}
