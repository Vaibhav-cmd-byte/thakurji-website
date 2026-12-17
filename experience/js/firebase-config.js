// ─────────────────────────────────────────────────────────────
//  Firebase settings for the admin panel, live prices and orders.
//  Paste the values from Firebase console → Project settings →
//  Your apps → Web app → "firebaseConfig".
//  These values are PUBLIC by design (they only identify the
//  project). Security comes from the login + firestore.rules,
//  never put a password here.
//  While apiKey is empty the site simply uses the prices in
//  content.js and orders go only to WhatsApp, nothing breaks.
// ─────────────────────────────────────────────────────────────
export const FIREBASE = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
