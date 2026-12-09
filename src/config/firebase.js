import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAbTFJkDSI9yhljcNyYSIecfZ-RqFSc5zU',
  authDomain: 'my-react-app-84124.firebaseapp.com',
  projectId: 'my-react-app-84124',
  storageBucket: 'my-react-app-84124.firebasestorage.app',
  messagingSenderId: '457852447544',
  appId: '1:457852447544:web:ec6e839a46cdd92dc8afcd',
  measurementId: 'G-HNYZPG3G21',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
