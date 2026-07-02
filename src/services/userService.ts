import { getFirestore, doc, setDoc, getDoc, serverTimestamp, collection, addDoc } from "@react-native-firebase/firestore";
import { AppUser } from "../types/user";

const USERS_COLLECTION = "users";

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

export const buildUserNameFormatted = (name: string) => {
  return name
    .trim()
    .split(/\s+/)
    .map(capitalize)
    .join(" ");
};

export const buildInitials = (userName: string, phone: string) => {
  const nameTokens = userName
    .trim()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (nameTokens.length >= 2) {
    return `${nameTokens[0][0]}${nameTokens[1][0]}`.toUpperCase();
  }

  if (nameTokens.length === 1 && nameTokens[0].length >= 2) {
    return nameTokens[0].slice(0, 2).toUpperCase();
  }

  // Fallback if no valid name tokens
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const lastTwoDigits = cleanPhone.slice(-2) || "00";
  return `R${lastTwoDigits}`;
};

export const toSvgDataUri = (initials: string, backgroundColor: string, textColor: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="80" fill="${backgroundColor}"/><text x="80" y="98" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="60" font-weight="700" fill="${textColor}">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const syncFirestoreUserFromAuth = async ({
  uid,
  userName,
  phoneNumber,
}: {
  uid: string;
  userName: string;
  phoneNumber: string;
}): Promise<AppUser> => {
  const db = getFirestore();
  
  const formattedName = buildUserNameFormatted(userName);
  const initials = buildInitials(formattedName, phoneNumber);
  
  // Theme styling (Brand Green accent, Ink/dark navy text)
  const avatarBackgroundColor = "#c7df00";
  const avatarTextColor = "#111923";
  const avatarUri = toSvgDataUri(initials, avatarBackgroundColor, avatarTextColor);

  const documentRef = doc(db, USERS_COLLECTION, uid);
  const existingDoc = await getDoc(documentRef);

  const timestamp = new Date().toISOString();

  await setDoc(
    documentRef,
    {
      uid,
      userName: formattedName,
      phoneNumber,
      isActive: true,
      avatarInitials: initials,
      avatarBackgroundColor,
      avatarTextColor,
      avatarUri,
      updatedAt: serverTimestamp(),
      ...((typeof existingDoc.exists === 'function' ? existingDoc.exists() : existingDoc.exists)
        ? {}
        : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );

  const docExists = typeof existingDoc.exists === 'function' ? existingDoc.exists() : existingDoc.exists;

  return {
    id: uid,
    userName: formattedName,
    phoneNumber,
    isActive: true,
    avatarInitials: initials,
    avatarBackgroundColor,
    avatarTextColor,
    avatarUri,
    createdAt: docExists && existingDoc.data()?.createdAt?.toDate 
      ? existingDoc.data()?.createdAt.toDate().toISOString() 
      : timestamp,
    updatedAt: timestamp,
  };
};

export const updateIgnitionLock = async (uid: string, isLocked: boolean) => {
  const db = getFirestore();
  const documentRef = doc(db, USERS_COLLECTION, uid);
  await setDoc(documentRef, { 
    isIgnitionLocked: isLocked, 
    updatedAt: serverTimestamp() 
  }, { merge: true });
};

export const updateImmobiliser = async (uid: string, isImmobilised: boolean) => {
  const db = getFirestore();
  const documentRef = doc(db, USERS_COLLECTION, uid);
  await setDoc(documentRef, { 
    isImmobilised: isImmobilised, 
    updatedAt: serverTimestamp() 
  }, { merge: true });
};

export const updateGeofence = async (uid: string, geofence: { latitude: number; longitude: number; radius: number; isArmed: boolean }) => {
  const db = getFirestore();
  const documentRef = doc(db, USERS_COLLECTION, uid);
  await setDoc(documentRef, { 
    geofence: geofence, 
    updatedAt: serverTimestamp() 
  }, { merge: true });
};

export const shareKey = async (uid: string, phoneNumber: string) => {
  const db = getFirestore();
  const sharedKeysRef = collection(db, USERS_COLLECTION, uid, "sharedKeys");
  
  // Set expiry to 24 hours from now
  const expiryDate = new Date();
  expiryDate.setHours(expiryDate.getHours() + 24);
  
  await addDoc(sharedKeysRef, {
    phoneNumber,
    createdAt: serverTimestamp(),
    expiresAt: expiryDate.toISOString(),
    isActive: true
  });
};

export const logActivity = async (uid: string, activityData: any) => {
  const db = getFirestore();
  const activitiesRef = collection(db, USERS_COLLECTION, uid, "activities");
  await addDoc(activitiesRef, {
    ...activityData,
    createdAt: serverTimestamp()
  });
};
