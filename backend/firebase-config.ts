// firebase-config.ts
import { initializeApp } from 'firebase/app';
import {
  getMessaging,
  getToken,
  onMessage,
  deleteToken,
} from 'firebase/messaging';
import type { MessagePayload } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: 'AIzaSyAVAvQs13q4mzD1RIdw8bxtsPcCfeXCG8U',
  authDomain: 'stackoverpro.firebaseapp.com',
  projectId: 'stackoverpro',
  storageBucket: 'stackoverpro.firebasestorage.app',
  messagingSenderId: '138848644371',
  appId: '1:138848644371:web:b63e5fb3479d738e857ee6',
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// Request permission and get token
export async function requestNotificationPermission() {
  try {
    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey:
          'BFX_nTKXIUMipUFXpb3KaAuCF8d5zWVWNXP7V6YFKSf23ZF1j-Zh5kU7R5rAM3BTViwNDK1AHQJkB618LIXuHRk',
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
}

function getUserId(): number {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.id || 0;
}

function getAuthToken(): string {
  return localStorage.getItem('token') || ''; // تأكد من المفتاح الصحيح
}

// Export messaging for advanced usage
export { messaging };
