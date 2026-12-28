'use client'
import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { firebaseConfig } from './firebase-config'

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
const auth = getAuth(app)
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })

export const watchUser = (callback: Parameters<typeof onAuthStateChanged>[1]) =>
  onAuthStateChanged(auth, callback)
export const googleLogin = () => signInWithPopup(auth, provider)
export const logout = () => signOut(auth)
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email)
export function emailLogin(email: string, password: string, create: boolean) {
  return create
    ? createUserWithEmailAndPassword(auth, email, password)
    : signInWithEmailAndPassword(auth, email, password)
}
export async function rename(name: string) {
  if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name })
}
