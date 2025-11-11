import * as admin from 'firebase-admin';

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
});

async function testFirebase() {
  try {
    const message = {
      notification: {
        title: 'Test Notification',
        body: 'Firebase is working!',
      },
      token: 'your-test-device-token-here', // Replace with actual token
    };

    const response = await admin.messaging().send(message);
    console.log('✅ Successfully sent message:', response);
  } catch (error) {
    console.error('❌ Error sending message:', error);
  }
}

testFirebase();
