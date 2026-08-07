import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  age: number | null;
  cycleLength: number;
  createdAt?: unknown;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function getFirebaseErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: string }).code === "string"
  ) {
    const code = (error as { code: string }).code;

    switch (code) {
      case "auth/email-already-in-use":
        return "This email is already registered.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/user-not-found":
        return "No account found with this email.";
      case "auth/wrong-password":
        return "Incorrect password.";
      case "auth/invalid-credential":
        return "Invalid email or password.";
      case "auth/weak-password":
        return "Password must be at least 6 characters.";
      case "auth/too-many-requests":
        return "Too many attempts. Please try again later.";
      case "auth/network-request-failed":
        return "Network error. Please check your internet connection.";
      case "auth/user-disabled":
        return "This account has been disabled.";
      case "auth/operation-not-allowed":
        return "Email/password sign-in is not enabled in Firebase.";
      default:
        return code;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export async function signUpUser(
  name: string,
  email: string,
  password: string,
  age?: number | null,
  cycleLength?: number | null
) {
  const cleanName = name.trim();
  const cleanEmail = normalizeEmail(email);
  const parsedAge = typeof age === "number" && !Number.isNaN(age) ? age : null;
  const parsedCycleLength =
    typeof cycleLength === "number" && !Number.isNaN(cycleLength)
      ? cycleLength
      : 28;

  if (!cleanName) {
    throw new Error("Please enter your name.");
  }

  if (!cleanEmail) {
    throw new Error("Please enter your email address.");
  }

  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );

    const user = userCredential.user;

    await updateProfile(user, {
      displayName: cleanName,
    });

    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      name: cleanName,
      email: cleanEmail,
      age: parsedAge,
      cycleLength: parsedCycleLength,
      createdAt: serverTimestamp(),
    });

    await sendEmailVerification(user);

    return user;
  } catch (error: unknown) {
    console.error("SIGNUP ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}

export async function loginUser(email: string, password: string) {
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) {
    throw new Error("Please enter your email address.");
  }

  if (!password.trim()) {
    throw new Error("Please enter your password.");
  }

  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );

    console.log("LOGIN SUCCESS:", userCredential.user.email);

    return userCredential.user;
  } catch (error: unknown) {
    console.error("LOGIN ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}

export async function resendVerificationEmail(
  email: string,
  password: string
) {
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) {
    throw new Error("Please enter your email address.");
  }

  if (!password.trim()) {
    throw new Error("Please enter your password.");
  }

  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );

    const user = userCredential.user;

    await sendEmailVerification(user);
    await signOut(auth);
  } catch (error: unknown) {
    console.error("RESEND VERIFICATION ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}

export async function sendResetPasswordEmail(email: string) {
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) {
    throw new Error("Please enter your email address.");
  }

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (error: unknown) {
    console.error("RESET PASSWORD ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error: unknown) {
    console.error("LOGOUT ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!uid.trim()) {
    return null;
  }

  try {
    const snapshot = await getDoc(doc(db, "users", uid));

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data() as UserProfile;
  } catch (error: unknown) {
    console.error("GET USER PROFILE ERROR:", error);
    throw new Error(getFirebaseErrorMessage(error));
  }
}