import { supabase } from '@/lib/supabase';

export interface ImportedIngredient {
  name: string;
  amount: number | null;
  unit: string;
  category: string;
}

export interface ImportedRecipe {
  partial: boolean;
  title: string;
  description: string | null;
  imageUrl: string | null;
  sourceUrl: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  ingredients: ImportedIngredient[];
  steps: string[];
}

/**
 * Call the 'import-recipe' Supabase Edge Function to extract recipe metadata from a public URL.
 */
export async function importRecipeFromUrl(rawUrl: string): Promise<ImportedRecipe> {
  const url = rawUrl.trim();
  if (!url) {
    throw new Error('Please enter a website URL.');
  }

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    throw new Error('Please enter a valid URL starting with http:// or https://');
  }

  // Invoke Supabase Edge Function
  const { data, error } = await supabase.functions.invoke<ImportedRecipe | { error: string }>(
    'import-recipe',
    {
      body: { url },
    }
  );

  if (error) {
    console.error('[importRecipe] Edge Function invoke error:', error);
    let detailedMessage = error.message || 'Failed to import recipe.';

    try {
      if (error && 'context' in error && (error as any).context) {
        const errorJson = await (error as any).context.json();
        if (errorJson && errorJson.error) {
          detailedMessage = errorJson.error;
        }
      }
    } catch (_) {
      // Fallback to error.message
    }

    if (
      detailedMessage.includes('FunctionsFetchError') ||
      detailedMessage.includes('Failed to send a request')
    ) {
      throw new Error(
        'The "import-recipe" Edge Function could not be reached. If you have not deployed it yet, run: supabase functions deploy import-recipe'
      );
    }

    throw new Error(detailedMessage);
  }

  if (!data) {
    throw new Error('No data received from the recipe import service.');
  }

  if ('error' in data && data.error) {
    throw new Error(data.error);
  }

  return data as ImportedRecipe;
}

/**
 * Downloads an external recipe image and stores it in the 'recipe-images' Supabase storage bucket,
 * ensuring the recipe does not depend on the third-party website's hosting.
 */
export async function transferRemoteImageToStorage(
  remoteImageUrl: string,
  userId: string,
  recipeId: string
): Promise<string | null> {
  if (!remoteImageUrl || !remoteImageUrl.startsWith('http')) {
    return null;
  }

  try {
    const filePath = `${userId}/${recipeId}.jpg`;

    // Fetch the remote image as Blob
    const response = await fetch(remoteImageUrl, {
      headers: {
        'Accept': 'image/jpeg,image/png,image/webp,image/*',
      },
    });

    if (!response.ok) {
      console.warn(`[storage] Could not download remote image: HTTP ${response.status}`);
      return remoteImageUrl; // fallback to external URL
    }

    const blob = await response.blob();

    // Upload to Supabase Storage bucket 'recipe-images'
    const { error: uploadError } = await supabase.storage
      .from('recipe-images')
      .upload(filePath, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      console.warn('[storage] Failed to save transferred image:', uploadError.message);
      return remoteImageUrl;
    }

    const { data: publicData } = supabase.storage
      .from('recipe-images')
      .getPublicUrl(filePath);

    return `${publicData.publicUrl}?t=${Date.now()}`;
  } catch (err: any) {
    console.warn('[storage] Transfer remote image exception:', err?.message || err);
    return remoteImageUrl;
  }
}
