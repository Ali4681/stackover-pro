importScripts(
  'https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js',
);
importScripts(
  'https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js',
);

firebase.initializeApp({
  apiKey: 'AIzaSyAVAvQs13q4mzD1RIdw8bxtsPcCfeXCG8U',
  authDomain: 'stackoverpro.firebaseapp.com',
  projectId: 'stackoverpro',
  storageBucket: 'stackoverpro.firebasestorage.app',
  messagingSenderId: '138848644371',
  appId: '1:138848644371:web:b63e5fb3479d738e857ee6',
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('Received background message:', payload);

  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png',
    badge: '/badge.png',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const questionId = event.notification.data?.questionId;
  if (questionId) {
    event.waitUntil(clients.openWindow(`/questions/${questionId}`));
  }
});
