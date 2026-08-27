import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  updateProfile,
  updateEmail as fbUpdateEmail,
  updatePassword as fbUpdatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null); // extra fields not on the Firebase Auth user object (photo, createdAt)
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const ref = doc(db, "users", u.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setProfile(snap.data());
        } else {
          const fresh = { displayName: u.displayName || "", photoURL: null, createdAt: serverTimestamp() };
          await setDoc(ref, fresh, { merge: true });
          setProfile({ ...fresh, createdAt: new Date().toISOString() });
        }
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const wrap = useCallback(async (fn) => {
    setAuthError(null);
    try {
      return await fn();
    } catch (e) {
      setAuthError(friendlyError(e));
      throw e;
    }
  }, []);

  const signUp = useCallback(
    (email, password, displayName) =>
      wrap(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (displayName) await updateProfile(cred.user, { displayName });
        await setDoc(doc(db, "users", cred.user.uid), { displayName: displayName || "", photoURL: null, createdAt: serverTimestamp() }, { merge: true });
        return cred.user;
      }),
    [wrap]
  );

  const logIn = useCallback((email, password) => wrap(() => signInWithEmailAndPassword(auth, email, password)), [wrap]);

  const logInWithGoogle = useCallback(
    () =>
      wrap(async () => {
        const cred = await signInWithPopup(auth, new GoogleAuthProvider());
        await setDoc(doc(db, "users", cred.user.uid), { displayName: cred.user.displayName || "", createdAt: serverTimestamp() }, { merge: true });
        return cred.user;
      }),
    [wrap]
  );

  const logOut = useCallback(() => wrap(() => signOut(auth)), [wrap]);

  const sendReset = useCallback((email) => wrap(() => sendPasswordResetEmail(auth, email)), [wrap]);

  const verifyResetCode = useCallback((oobCode) => wrap(() => verifyPasswordResetCode(auth, oobCode)), [wrap]);

  const confirmReset = useCallback((oobCode, newPassword) => wrap(() => confirmPasswordReset(auth, oobCode, newPassword)), [wrap]);

  const reauthenticate = useCallback(
    (currentPassword) =>
      wrap(() => {
        const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
        return reauthenticateWithCredential(auth.currentUser, cred);
      }),
    [wrap]
  );

  const changeDisplayName = useCallback(
    (name) =>
      wrap(async () => {
        await updateProfile(auth.currentUser, { displayName: name });
        await setDoc(doc(db, "users", auth.currentUser.uid), { displayName: name }, { merge: true });
        setUser({ ...auth.currentUser });
        setProfile((p) => ({ ...p, displayName: name }));
      }),
    [wrap]
  );

  const changeEmail = useCallback(
    (newEmail, currentPassword) =>
      wrap(async () => {
        await reauthenticate(currentPassword);
        await fbUpdateEmail(auth.currentUser, newEmail);
        setUser({ ...auth.currentUser });
      }),
    [wrap, reauthenticate]
  );

  const changePassword = useCallback(
    (newPassword, currentPassword) =>
      wrap(async () => {
        await reauthenticate(currentPassword);
        await fbUpdatePassword(auth.currentUser, newPassword);
      }),
    [wrap, reauthenticate]
  );

  const changeAvatar = useCallback(
    (dataUrl) =>
      wrap(async () => {
        await setDoc(doc(db, "users", auth.currentUser.uid), { photoURL: dataUrl }, { merge: true });
        setProfile((p) => ({ ...p, photoURL: dataUrl }));
      }),
    [wrap]
  );

  const value = {
    user,
    profile,
    authLoading,
    authError,
    setAuthError,
    isFirebaseConfigured,
    signUp,
    logIn,
    logInWithGoogle,
    logOut,
    sendReset,
    verifyResetCode,
    confirmReset,
    changeDisplayName,
    changeEmail,
    changePassword,
    changeAvatar,
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

function friendlyError(e) {
  const code = e?.code || "";
  const map = {
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/email-already-in-use": "An account already exists with that email.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/requires-recent-login": "Please re-enter your current password to confirm this change.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/expired-action-code": "This reset link has expired. Request a new one.",
    "auth/invalid-action-code": "This reset link is invalid or has already been used.",
  };
  return map[code] || e?.message || "Something went wrong. Please try again.";
}
