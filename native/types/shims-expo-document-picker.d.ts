// Minimal shim so TypeScript doesn't error if the package isn't installed yet.
declare module 'expo-document-picker' {
  export type DocumentPickerAsset = {
    uri: string;
    name?: string | null;
    mimeType?: string | null;
    size?: number | null;
  };
  export type DocumentPickerResult = {
    canceled: boolean;
    assets?: DocumentPickerAsset[];
  };
  export function getDocumentAsync(options?: any): Promise<DocumentPickerResult>;
}

