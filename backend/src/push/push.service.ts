import { Injectable, Logger } from '@nestjs/common';
import { FirebaseService } from 'src/firebase/firebase.service';

// ✅ Node 18+ has fetch built-in — no need for node-fetch import

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  sound?: string;
  data?: Record<string, any>;
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(private readonly firebaseService: FirebaseService) {}

  private isExpoToken(token: string): boolean {
    return (
      typeof token === 'string' &&
      (token.startsWith('ExponentPushToken') ||
        token.startsWith('ExpoPushToken'))
    );
  }

  /** Send to a single token (Expo or FCM/APNs) */
  async sendToToken(
    token: string,
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    if (!token) {
      this.logger.warn('⚠️ sendToToken called with empty token');
      return;
    }

    try {
      if (this.isExpoToken(token)) {
        await this.sendExpo([
          { to: token, title, body, data: data || {}, sound: 'default' },
        ]);
      } else {
        await this.firebaseService.sendToDevice(token, title, body, data);
      }
    } catch (err) {
      this.logger.error(
        `❌ Failed to send push to token ${token}: ${(err as Error).message}`,
      );
    }
  }

  /** Send to multiple tokens at once */
  async sendToMultipleTokens(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    if (!tokens?.length) return;

    const expoMsgs: ExpoPushMessage[] = [];
    const fcmTokens: string[] = [];

    for (const t of tokens) {
      if (this.isExpoToken(t)) {
        expoMsgs.push({
          to: t,
          title,
          body,
          data: data || {},
          sound: 'default',
        });
      } else {
        fcmTokens.push(t);
      }
    }

    const tasks: Promise<any>[] = [];

    if (expoMsgs.length) tasks.push(this.sendExpo(expoMsgs));
    if (fcmTokens.length) {
      tasks.push(
        this.firebaseService
          .sendToMultipleDevices(fcmTokens, title, body, data)
          .catch((e) =>
            this.logger.error(`❌ FCM multicast send failed: ${e.message}`),
          ),
      );
    }

    await Promise.allSettled(tasks);
  }

  // Aliases for backward compatibility
  async sendToDevice(
    token: string,
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    return this.sendToToken(token, title, body, data);
  }

  async sendToMultipleDevices(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    return this.sendToMultipleTokens(tokens, title, body, data);
  }

  /** Send Expo Push Notifications */
  private async sendExpo(messages: ExpoPushMessage[]): Promise<void> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(messages),
        });

        const text = await response.text();
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${text}`);
        }

        let json: any;
        try {
          json = JSON.parse(text);
        } catch {
          json = text;
        }

        this.logger.log(
          `✅ Expo push sent (attempt ${attempt}): ${JSON.stringify(json)}`,
        );
        return; // ✅ success, stop retrying
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `⚠️ Expo push attempt ${attempt} failed: ${lastError.message}`,
        );
        await new Promise((r) => setTimeout(r, 500 * attempt)); // exponential backoff
      }
    }

    this.logger.error(
      `❌ Failed to send Expo push after ${maxRetries} attempts: ${lastError?.message}`,
    );
  }
}
