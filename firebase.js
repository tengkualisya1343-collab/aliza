/* ============================================================
   DapurAliza — Firebase Auth + Firestore Sync
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const PUB_CFG_KEY = 'dapuraliza_public_hosting_cfg_v1';
let savedPubCfg = {};
try {
  savedPubCfg = JSON.parse(localStorage.getItem(PUB_CFG_KEY) || '{}');
} catch (e) {}

// Dual-Environment Config: Supports Canvas Runtime OR Public Hosting Config
const appId = typeof __app_id !== 'undefined' ? __app_id : 'dapuraliza-public';
let firebaseConfig = null;
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    firebaseConfig = JSON.parse(__firebase_config);
  } else if (savedPubCfg.firebaseConfig && savedPubCfg.firebaseConfig.apiKey) {
    firebaseConfig = savedPubCfg.firebaseConfig;
  }
} catch (e) { console.warn('Firebase config parse warning:', e); }

let firebaseReady = false;
let auth = null;
let db = null;
let unsubscribeSnapshot = null;
let isApplyingRemoteUpdate = false;

window.cloudSession = {
  enabled: false,
  user: null,
  isAnonymous: true,
  synced: false
};

if (firebaseConfig && firebaseConfig.apiKey) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    firebaseReady = true;
    window.cloudSession.enabled = true;

    // Rule 3: Auth Before Queries
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      await signInWithCustomToken(auth, __initial_auth_token);
    } else if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    onAuthStateChanged(auth, async (user) => {
      window.cloudSession.user = user;
      window.cloudSession.isAnonymous = !user || user.isAnonymous;
      window.cloudSession.synced = Boolean(user && !user.isAnonymous);

      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (user && !user.isAnonymous) {
        const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'kitchenData', 'main');

        try {
          const snap = await getDoc(userDocRef);
          if (!snap.exists()) {
            const starterPayload = window.getCleanStateForCloud();
            await setDoc(userDocRef, {
              ...starterPayload,
              ownerName: user.displayName || user.email?.split('@')[0] || 'Pengguna DapurAliza',
              updatedAt: Date.now()
            });
          }
        } catch (initErr) {
          console.warn('Firestore init check:', initErr);
        }

        unsubscribeSnapshot = onSnapshot(
          userDocRef,
          (docSnap) => {
            if (!docSnap.exists()) return;
            const remoteData = docSnap.data();
            if (remoteData && Array.isArray(remoteData.stok) && Array.isArray(remoteData.recipes)) {
              isApplyingRemoteUpdate = true;
              window.applyCloudStateToApp(remoteData);
              isApplyingRemoteUpdate = false;
              window.cloudSession.synced = true;
              window.updateAccountUI();
            }
          },
          (err) => {
            console.warn('Firestore snapshot error:', err);
            window.cloudSession.synced = false;
            window.updateAccountUI();
          }
        );
      } else {
        window.updateAccountUI();
      }
    });
  } catch (e) {
    console.warn('Firebase init fallback to local:', e);
  }
}

window.pushStateToCloud = async function(cleanStateObj) {
  if (!firebaseReady || !auth || !db || isApplyingRemoteUpdate) return;
  const user = auth.currentUser;
  if (!user || user.isAnonymous) return;

  try {
    const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'kitchenData', 'main');
    await setDoc(userDocRef, {
      ...cleanStateObj,
      updatedAt: Date.now()
    }, { merge: true });
    window.cloudSession.synced = true;
    window.updateAccountUI();
  } catch (err) {
    console.warn('Cloud save failed:', err);
  }
};

window.handleGoogleSignIn = async function() {
  if (!firebaseReady || !auth) {
    window.showToast('Firebase belum dikonfigurasi — DapurAliza berjalan lancar di Mode Lokal!', '💾');
    window.closeModal('modal-auth');
    return;
  }
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    window.closeModal('modal-auth');
    window.showToast(`Selamat datang di DapurAliza, ${cred.user.displayName || 'Aliza'}!`, '☁️');
  } catch (err) {
    window.showAuthError(err.message || 'Gagal masuk dengan Google.');
  }
};

window.handleEmailAuthSubmit = async function(e) {
  e.preventDefault();
  if (!firebaseReady || !auth) {
    window.showToast('Firebase belum dikonfigurasi — data tersimpan lokal di perangkatmu!', '💾');
    window.closeModal('modal-auth');
    return;
  }

  const mode = window._authFormMode || 'login';
  const email = document.getElementById('auth-email-input').value.trim();
  const pass = document.getElementById('auth-pass-input').value;
  const name = document.getElementById('auth-name-input').value.trim();

  try {
    if (mode === 'register') {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (name) await updateProfile(cred.user, { displayName: name });
      window.showToast(`Akun DapurAliza dibuat! Selamat datang, ${name || email.split('@')[0]}!`, '🎉');
    } else {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      window.showToast(`Berhasil masuk sebagai ${cred.user.displayName || cred.user.email}!`, '☁️');
    }
    window.closeModal('modal-auth');
  } catch (err) {
    window.showAuthError(err.message || 'Email atau password tidak sesuai.');
  }
};

window.handlePasswordReset = async function() {
  if (!firebaseReady || !auth) {
    window.showAuthError('Fitur reset password membutuhkan konfigurasi Firebase aktif.');
    return;
  }
  const email = document.getElementById('auth-email-input').value.trim();
  if (!email) {
    window.showAuthError('Masukkan alamat emailmu dulu di kolom Email, lalu klik Lupa password.');
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    window.showToast(`Link reset password terkirim ke ${email}`, '✉️');
  } catch (err) {
    window.showAuthError(err.message || 'Gagal mengirim email reset password.');
  }
};

window.syncGuestDataToCloudAccount = async function() {
  if (!firebaseReady || !auth || !auth.currentUser || auth.currentUser.isAnonymous) {
    window.showToast('Masuk ke akun Google/Email dulu untuk sinkronisasi cloud!', '☁️');
    return;
  }
  const localSnapshot = window.getLocalGuestSnapshot();
  if (!localSnapshot) return;
  await window.pushStateToCloud(localSnapshot);
  window.applyCloudStateToApp(localSnapshot);
  window.showToast('Seluruh stok kulkas, resep & jadwal tamu berhasil digabungkan ke akunmu!', '☁️');
  window.closeModal('modal-auth');
};

window.handleLogoutUser = async function() {
  if (!firebaseReady || !auth) return;
  try {
    await signOut(auth);
    await signInAnonymously(auth);
    window.closeModal('modal-auth');
    window.showToast('Berhasil keluar. Kembali ke Mode Tamu Lokal.', '👋');
  } catch (err) { console.error(err); }
};
