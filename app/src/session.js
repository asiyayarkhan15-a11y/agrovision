// Who is using the app: a Firebase account (email + password) or a guest kept only in memory.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth } from "./firebase";
import { isFirebaseConfigured } from "./firebaseConfig";

const SessionContext = createContext(null);

const toUser = (fbUser) => ({ uid: fbUser.uid, name: fbUser.displayName, email: fbUser.email, isGuest: false });

function requireConfig() {
  if (!isFirebaseConfigured) {
    const e = new Error("Firebase config is missing");
    e.code = "app/not-configured";
    throw e;
  }
}

// Firebase error code -> key in en.json / ur.json
export function authErrorKey(error) {
  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "auth.errorWrongCredentials";
    case "auth/email-already-in-use":
      return "auth.errorEmailInUse";
    case "auth/invalid-email":
      return "auth.errorEmail";
    case "auth/weak-password":
      return "auth.errorPassword";
    case "auth/too-many-requests":
      return "auth.errorTooMany";
    case "auth/network-request-failed":
      return "auth.errorNetwork";
    case "app/not-configured":
      return "auth.errorNotConfigured";
    default:
      return "auth.errorGeneric";
  }
}

export function SessionProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [guest, setGuest] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, (fbUser) => {
        setFirebaseUser(fbUser ? toUser(fbUser) : null);
        setInitializing(false);
      }),
    []
  );

  const value = useMemo(
    () => ({
      user: firebaseUser ?? guest,
      initializing,
      async logIn(email, password) {
        requireConfig();
        await signInWithEmailAndPassword(auth, email, password);
        setGuest(null);
      },
      async signUp(name, email, password) {
        requireConfig();
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(user, { displayName: name });
        // the auth listener fired before the name was set, so store the updated user ourselves
        setFirebaseUser(toUser(user));
        setGuest(null);
      },
      async resetPassword(email) {
        requireConfig();
        await sendPasswordResetEmail(auth, email);
      },
      continueAsGuest() {
        setGuest({ uid: null, name: null, email: null, isGuest: true });
      },
      async logOut() {
        setGuest(null);
        if (auth.currentUser) await signOut(auth);
      },
    }),
    [firebaseUser, guest, initializing]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
