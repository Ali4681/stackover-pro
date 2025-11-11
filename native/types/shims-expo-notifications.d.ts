// Minimal shim for expo-notifications to keep TS happy if not installed yet.
declare module 'expo-notifications' {
  export type NotificationPermissionsStatus = {
    granted: boolean;
    canAskAgain?: boolean;
    status?: string;
  };

  export function getPermissionsAsync(): Promise<NotificationPermissionsStatus>;
  export function requestPermissionsAsync(): Promise<NotificationPermissionsStatus>;
  export function getDevicePushTokenAsync(config?: any): Promise<{ data: string }>;
  export function getExpoPushTokenAsync(options?: any): Promise<{ data: string }>;
}
