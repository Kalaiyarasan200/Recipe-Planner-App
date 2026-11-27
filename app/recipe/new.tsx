import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import RecipeForm from '@/components/RecipeForm';

export default function NewRecipeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return <RecipeForm mode={id ? 'edit' : 'create'} recipeId={id} />;
}
