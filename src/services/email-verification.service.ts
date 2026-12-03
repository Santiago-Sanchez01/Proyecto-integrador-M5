import { reload, sendEmailVerification } from 'firebase/auth'
import { auth } from '../config/firebase'

function verificationUser(uid: string) {
  const user = auth.currentUser
  if (!user || user.uid !== uid || !user.email) throw { code: 'auth/user-token-expired' }
  return user
}

export function currentEmailVerified(uid: string) {
  return auth.currentUser?.uid === uid && auth.currentUser.emailVerified
}

export async function refreshEmailVerification(uid: string) {
  const user = verificationUser(uid)
  await reload(user)
  return verificationUser(uid).emailVerified
}

export async function requestEmailVerification(uid: string): Promise<'sent' | 'verified'> {
  if (await refreshEmailVerification(uid)) return 'verified'
  await sendEmailVerification(verificationUser(uid))
  verificationUser(uid)
  return 'sent'
}
