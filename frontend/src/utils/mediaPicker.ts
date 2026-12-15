import { Alert, AlertButton } from "react-native";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import { pick, types } from "@react-native-documents/picker";

export interface PickedDocument {
  dataUrl: string;
  name: string;
}

/**
 * Shows a native alert dialog.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  Alert.alert(title, message, buttons);
}

/**
 * Picks an image from the device photo library and returns a data URL.
 */
export async function pickImageFromLibrary(): Promise<string | null> {
  const res = await launchImageLibrary({
    mediaType: "photo",
    quality: 0.8,
    includeBase64: true,
    selectionLimit: 1,
  });

  if (res.didCancel) return null;
  if (res.errorCode) {
    throw new Error(res.errorMessage || "Failed to select photo.");
  }

  const asset = res.assets?.[0];
  if (asset?.base64) {
    const mime = asset.type || "image/jpeg";
    return `data:${mime};base64,${asset.base64}`;
  }
  return null;
}

/**
 * Captures a photo with the device camera and returns a data URL.
 */
export async function capturePhotoFromCamera(): Promise<string | null> {
  const res = await launchCamera({
    mediaType: "photo",
    quality: 0.8,
    includeBase64: true,
    saveToPhotos: false,
  });

  if (res.didCancel) return null;
  if (res.errorCode) {
    throw new Error(res.errorMessage || "Failed to capture photo.");
  }

  const asset = res.assets?.[0];
  if (asset?.base64) {
    const mime = asset.type || "image/jpeg";
    return `data:${mime};base64,${asset.base64}`;
  }
  return null;
}

function readUriAsDataUrl(uri: string): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Failed to convert file to base64."));
        }
      };
      reader.onerror = () => reject(new Error("Failed to read selected file."));
      reader.readAsDataURL(blob);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Picks a PDF document on iOS/Android and returns its data URL and filename.
 */
export async function pickPdfDocument(): Promise<PickedDocument | null> {
  try {
    const results = await pick({
      type: [types.pdf],
      allowMultiSelection: false,
    });
    const file = results?.[0];
    if (!file?.uri) return null;

    const dataUrl = await readUriAsDataUrl(file.uri);
    return {
      dataUrl,
      name: file.name || "report.pdf",
    };
  } catch (err: any) {
    if (err?.code === "OPERATION_CANCELED") {
      return null;
    }
    throw err;
  }
}
