import type { AlertButton } from "react-native";

export interface PickedDocument {
  dataUrl: string;
  name: string;
}

/**
 * Web-compatible alert/confirm helper matching React Native Alert.alert signatures.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  const fullText = message ? `${title}\n\n${message}` : title;
  if (buttons && buttons.length > 1) {
    const confirmBtn =
      buttons.find((b) => b.style !== "cancel") || buttons[buttons.length - 1];
    const cancelBtn = buttons.find((b) => b.style === "cancel");
    if (window.confirm(fullText)) {
      confirmBtn?.onPress?.();
    } else {
      cancelBtn?.onPress?.();
    }
    return;
  }

  window.alert(fullText);
  buttons?.[0]?.onPress?.();
}

function pickFileViaInput(
  accept: string,
  capture?: string
): Promise<{ dataUrl: string; name: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    if (capture) {
      input.setAttribute("capture", capture);
    }
    input.style.display = "none";

    let settled = false;
    const cleanup = () => {
      window.removeEventListener("focus", onWindowFocus);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };

    const onWindowFocus = () => {
      setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          settled = true;
          cleanup();
          resolve(null);
        }
      }, 300);
    };

    input.onchange = () => {
      settled = true;
      const file = input.files?.[0];
      if (!file) {
        cleanup();
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        cleanup();
        if (typeof reader.result === "string") {
          resolve({ dataUrl: reader.result, name: file.name });
        } else {
          reject(new Error("Could not read selected file."));
        }
      };
      reader.onerror = () => {
        cleanup();
        reject(new Error("Failed to read selected file."));
      };
      reader.readAsDataURL(file);
    };

    window.addEventListener("focus", onWindowFocus, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Picks an image file in the browser and returns a data URL.
 */
export async function pickImageFromLibrary(): Promise<string | null> {
  const picked = await pickFileViaInput("image/*");
  return picked ? picked.dataUrl : null;
}

/**
 * Captures or selects an image using browser camera/file input.
 */
export async function capturePhotoFromCamera(): Promise<string | null> {
  const picked = await pickFileViaInput("image/*", "environment");
  return picked ? picked.dataUrl : null;
}

/**
 * Picks a PDF document in the browser and returns its data URL and filename.
 */
export async function pickPdfDocument(): Promise<PickedDocument | null> {
  return await pickFileViaInput("application/pdf");
}
