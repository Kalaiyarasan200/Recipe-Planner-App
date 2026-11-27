import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

/**
 * Open device/web image picker and resize the photo to max 1024px width using expo-image-manipulator.
 */
export async function pickAndProcessRecipeImage(): Promise<string | null> {
  // On native platforms, ask for permissions
  if (Platform.OS !== 'web') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access photos is needed to upload recipe images.');
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.85,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const sourceUri = asset.uri;

  // Resize using expo-image-manipulator to max 1024px width
  const actions: ImageManipulator.Action[] = [];
  if (!asset.width || asset.width > 1024) {
    actions.push({ resize: { width: 1024 } });
  }

  const manipulated = await ImageManipulator.manipulateAsync(
    sourceUri,
    actions,
    {
      compress: 0.82,
      format: ImageManipulator.SaveFormat.JPEG,
    }
  );

  return manipulated.uri;
}

/**
 * Upload an image to the 'recipe-images' Supabase storage bucket under the user's folder: {user_id}/{recipe_id}.jpg
 */
export async function uploadRecipeImage(
  localUri: string,
  userId: string,
  recipeId: string
): Promise<string> {
  const filePath = `${userId}/${recipeId}.jpg`;

  // Convert URI to Blob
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

  // Return public URL with cache-busting timestamp
  return `${publicData.publicUrl}?t=${Date.now()}`;
}
