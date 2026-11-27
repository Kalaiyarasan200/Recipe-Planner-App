import { supabase } from '@/lib/supabase';

const MAX_IMAGE_WIDTH = 1024;
const JPEG_QUALITY = 0.82;

/**
 * Resize an image File on Web using an HTML5 Canvas and return a JPEG data URL.
 */
function resizeWebImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > MAX_IMAGE_WIDTH) {
          const ratio = MAX_IMAGE_WIDTH / targetWidth;
          targetWidth = MAX_IMAGE_WIDTH;
          targetHeight = Math.round(targetHeight * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable to process image.'));
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load the selected image file.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Web fallback for expo-image-picker using an HTML file input + canvas resize.
 */
export async function pickAndProcessRecipeImage(): Promise<string | null> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }

  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';

    let settled = false;
    let focusTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (focusTimer) clearTimeout(focusTimer);
      window.removeEventListener('focus', onWindowFocus);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };

    const finishNull = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    };

    const onWindowFocus = () => {
      // Allow onchange to fire first when returning from OS file dialog
      focusTimer = setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          finishNull();
        }
      }, 450);
    };

    input.onchange = async () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      cleanup();

      if (!file) {
        resolve(null);
        return;
      }

      try {
        const processedDataUrl = await resizeWebImageFile(file);
        resolve(processedDataUrl);
      } catch (err) {
        reject(err);
      }
    };

    input.addEventListener('cancel', finishNull);
    window.addEventListener('focus', onWindowFocus, { once: true });

    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Upload an image (data URL or blob URL) to the 'recipe-images' Supabase storage bucket.
 */
export async function uploadRecipeImage(
  localUri: string,
  userId: string,
  recipeId: string
): Promise<string> {
  const filePath = `${userId}/${recipeId}.jpg`;

  const response = await fetch(localUri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from('recipe-images')
    .upload(filePath, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    console.error('[storage] Upload error:', uploadError.message);
    throw new Error(`Failed to upload recipe image: ${uploadError.message}`);
  }

  const { data: publicData } = supabase.storage
    .from('recipe-images')
    .getPublicUrl(filePath);

  return `${publicData.publicUrl}?t=${Date.now()}`;
}
