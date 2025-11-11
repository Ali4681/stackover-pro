// firebase-config.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getMessaging,
  getToken,
  onMessage,
  deleteToken,
  isSupported,
  type Messaging,
  type MessagePayload,
} from 'firebase/messaging';

// Build Firebase config from Next.js public env vars
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY as string,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN as string,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID as string,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET as string,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID as string,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID as string | undefined,
};

// Initialize app once
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Lazy getter to safely access Messaging only on supported clients
let messagingOnce: Promise<Messaging | null> | null = null;
export function getMessagingIfSupported(): Promise<Messaging | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!messagingOnce) {
    messagingOnce = isSupported().then((supported) => (supported ? getMessaging(app) : null));
  }
  return messagingOnce;
}

// Request permission and get token
export async function requestNotificationPermission() {
  try {
    const messaging = await getMessagingIfSupported();
    if (!messaging) return null;

    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      });

      if (token) {
        console.log('FCM Token:', token);

        const userId = getUserId();
        const authToken = getAuthToken();

        if (!userId || !authToken) {
          console.error('User not authenticated');
          return null;
        }

        // Send token to backend
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/users/${userId}/fcm-token`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ fcmToken: token }),
          },
        );

        if (!response.ok) {
          throw new Error('Failed to save FCM token');
        }

        localStorage.setItem('fcm_token', token);
        return token;
      }
    }
  } catch (error) {
    console.error('Error requesting permission:', error);
    return null;
  }
}

// Delete token on logout
export async function removeNotificationToken() {
  try {
    const messaging = await getMessagingIfSupported();
    if (!messaging) return;
    await deleteToken(messaging);
    localStorage.removeItem('fcm_token');
    console.log('FCM token deleted');
  } catch (error) {
    console.error('Error deleting token:', error);
  }
}

// Listen for foreground messages
export function setupNotificationListener(
  onNotificationReceived?: (payload: MessagePayload) => void,
) {
  // Ensure messaging is available before attaching listener
  getMessagingIfSupported().then((messaging) => {
    if (!messaging) return;
    onMessage(messaging, (payload) => {
      console.log('Message received: ', payload);

      // Extract notification details
      const title = payload.notification?.title || 'New Notification';
      const body = payload.notification?.body || '';
      const data = payload.data || {};

      // Show browser notification
      if (Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: '/logo.png',
          data,
        });

        // Handle notification click
        notification.onclick = () => {
          window.focus();
          if (data.questionId) {
            window.location.href = `/questions/${data.questionId}`;
          }
          notification.close();
        };
      }

      // Call custom callback
      if (onNotificationReceived) {
        onNotificationReceived(payload);
      }
    });
  });
}

function getUserId(): number {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.id || 0;
}

function getAuthToken(): string {
  return localStorage.getItem('token') || '';
}

// Optionally export the getter for advanced usage
export { type MessagePayload };

