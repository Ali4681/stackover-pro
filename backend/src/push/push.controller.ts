import { Controller, Post, Body, Logger } from '@nestjs/common';
import fetch from 'node-fetch'; // في حال لم تكن على Node 18+

@Controller('push')
export class PushController {
  private readonly logger = new Logger(PushController.name);

  @Post('verify')
  async verifyToken(@Body() body: { token: string }) {
    const { token } = body;

    if (!token || !token.startsWith('ExponentPushToken')) {
      return {
        valid: false,
        message: '❌ Invalid format — must start with ExponentPushToken[...]',
      };
    }

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify([
          {
            to: token,
            title: '🔔 Expo Token Verification',
            body: 'This is a test notification to check if your token is valid.',
          },
        ]),
      });

      // 👇 نعرّف المتغير كـ any لتفادي التحذير
      const data: any = await response.json();

      const result = data?.data?.[0];

      if (!result) {
        return { valid: false, message: '❌ Unexpected Expo response', data };
      }

      if (result.status === 'ok') {
        this.logger.log(`✅ Token ${token} is valid`);
        return { valid: true, message: '✅ Token is valid and registered' };
      }

      this.logger.warn(
        `⚠️ Token ${token} invalid: ${result.message || 'Unknown error'}`,
      );
      return {
        valid: false,
        message: result.message || '❌ Invalid or expired token',
        details: result.details || null,
      };
    } catch (error) {
      this.logger.error('❌ Verification request failed', error);
      return { valid: false, message: (error as Error).message };
    }
  }
}
