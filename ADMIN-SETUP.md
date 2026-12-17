# Thakur Ji Sweets Admin: one-time setup (about 10 minutes, free)

Admin page: **https://thakurjisweets.com/admin/**
Until these steps are done, the site keeps working exactly as before (prices from `content.js`, orders only on WhatsApp).

## 1. Firebase project banao
1. https://console.firebase.google.com par apne Google account se login karo.
2. **Add project** → name `thakurji-sweets` → Google Analytics off → **Create**.
3. Plan **Spark (free)** hi rehne do. Card ki zaroorat nahi.

## 2. Login (Authentication) chalu karo
1. Left menu → **Build → Authentication → Get started**.
2. **Sign-in method → Email/Password → Enable → Save**.
3. **Users → Add user** → apna email + strong password daalo. Yahi admin login hai.
4. **Settings → Authorized domains → Add domain** → `thakurjisweets.com`.

## 3. Database (Firestore) banao
1. Left menu → **Build → Firestore Database → Create database**.
2. Location: **asia-south1 (Mumbai)** → **Start in production mode** → Create.
3. **Rules** tab kholo, poori `firestore.rules` file ka content paste karo.
4. Usme `OWNER_EMAIL@gmail.com` ki jagah step 2 wala apna email likho → **Publish**.

## 4. Website ko Firebase se jodo
1. Project Overview ke paas ⚙️ → **Project settings → Your apps → Web (</>)** → nickname `website` → Register.
2. Jo `firebaseConfig` dikhe, uski values `experience/js/firebase-config.js` me paste karo (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).
3. Commit / push. 1-2 minute me site update.
   (Ye values public hoti hain, chhupane ki zaroorat nahi. Security login + rules se hai.)

## 5. Use karo
- **/admin/** kholo → login.
- **Orders**: hamper ya 3D shop se jo bhi order WhatsApp pe bheja jaata hai, wo yahan bhi aata hai. Confirm → Ready → Done. Page khula rahe to naye order pe chime bajta hai.
- **Menu & prices**: rate badlo, "Sold out today" ya "Hide" lagao, naya item add karo → **Save & publish**. Website aur 3D shop dono turant update.
- Phone pe: admin page kholo → browser menu → **Add to Home screen**, app jaisa khulega.

## Dhyan rakho
- Password kisi ko mat do. Staff ke liye alag user banana ho to Authentication me add karo aur rules wali list me uska email bhi jodo: `['aapka@gmail.com', 'staff@gmail.com']`.
- Free plan me roz ~50,000 reads / 20,000 writes milte hain. Dukaan ke liye kaafi se zyada.
