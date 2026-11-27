import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  Platform,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { pickAndProcessRecipeImage, uploadRecipeImage } from '@/lib/storage';
import { createRecipe, getRecipe, updateRecipe, deleteRecipe } from '@/lib/db';
import { useAuthStore } from '@/store/auth';
import { RecipeDifficulty } from '@/types/database';
import { toast } from '@/store/toast';
import { haptic } from '@/lib/haptics';
import { useAppTheme } from '@/store/theme';

const COMMON_UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'piece'];
const COMMON_CATEGORIES = ['produce', 'dairy', 'meat', 'pantry', 'frozen', 'other'];
const QUICK_TAGS = ['Quick', 'Vegetarian', 'High-Protein', 'Breakfast', 'Dinner', 'Italian', 'Healthy', 'Gluten-Free'];

interface FormIngredient {
  id: string;
  name: string;
  amount: string;
  unit: string;
  category: string;
}

export interface RecipeFormProps {
  mode: 'create' | 'edit';
  recipeId?: string;
}

export default function RecipeForm({ mode, recipeId }: RecipeFormProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user } = useAuthStore();
  const { colors: themeColors, isDark } = useAppTheme();

  const isWide = width > 768;

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isNewLocalImage, setIsNewLocalImage] = useState(false);
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [cookMinutes, setCookMinutes] = useState('20');
  const [servings, setServings] = useState(2);
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>('medium');
  const [tags, setTags] = useState<string[]>(['Quick']);
  const [tagInput, setTagInput] = useState('');

  // Ingredients & Steps
  const [ingredients, setIngredients] = useState<FormIngredient[]>([
    { id: '1', name: '', amount: '1', unit: 'piece', category: 'produce' },
  ]);
  const [steps, setSteps] = useState<string[]>(['']);

  // Loading & Error States
  const [isLoadingInitial, setIsLoadingInitial] = useState(mode === 'edit');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [inlineErrors, setInlineErrors] = useState<{ title?: string; ingredients?: string; general?: string }>({});

  // Unit / Category Selector Modal or Popover helper
  const [activeUnitSelectorIndex, setActiveUnitSelectorIndex] = useState<number | null>(null);
  const [activeCategorySelectorIndex, setActiveCategorySelectorIndex] = useState<number | null>(null);

  // Load existing recipe data if in edit mode
  useEffect(() => {
    if (mode === 'edit' && recipeId) {
      loadExistingRecipe(recipeId);
    }
  }, [mode, recipeId]);

  const loadExistingRecipe = async (id: string) => {
    try {
      setIsLoadingInitial(true);
      const recipe = await getRecipe(id);
      if (!recipe) {
        Alert.alert('Error', 'Recipe could not be found.');
        router.back();
        return;
      }

      setTitle(recipe.title);
      setDescription(recipe.description || '');
      setImageUri(recipe.image_url);
      setPrepMinutes(String(recipe.prep_minutes || 0));
      setCookMinutes(String(recipe.cook_minutes || 0));
      setServings(recipe.servings || 2);
      setDifficulty(recipe.difficulty || 'medium');
      setTags(recipe.tags || []);
      setSteps(recipe.steps && recipe.steps.length > 0 ? recipe.steps : ['']);

      if (recipe.recipe_ingredients && recipe.recipe_ingredients.length > 0) {
        setIngredients(
          recipe.recipe_ingredients.map((ing) => ({
            id: ing.id,
            name: ing.name,
            amount: ing.amount !== null ? String(ing.amount) : '',
            unit: ing.unit || 'piece',
            category: (ing.category?.toLowerCase() as string) || 'other',
          }))
        );
      }
    } catch (err: any) {
      console.error('Failed to load recipe for editing:', err);
      Alert.alert('Error', err.message || 'Failed to load recipe.');
    } finally {
      setIsLoadingInitial(false);
    }
  };

  // Image Picking
  const handlePickImage = async () => {
    try {
      const pickedUri = await pickAndProcessRecipeImage();
      if (pickedUri) {
        setImageUri(pickedUri);
        setIsNewLocalImage(true);
      }
    } catch (err: any) {
      Alert.alert('Image Selection', err.message || 'Could not pick image.');
    }
  };

  // Tag Management
  const handleAddTag = (newTag: string) => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Ingredients Management
  const handleAddIngredient = () => {
    setIngredients([
      ...ingredients,
      { id: Date.now().toString(), name: '', amount: '1', unit: 'g', category: 'produce' },
    ]);
  };

  const handleUpdateIngredient = (index: number, key: keyof FormIngredient, value: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [key]: value };
    setIngredients(updated);
    if (key === 'name' && value.trim()) {
      setInlineErrors((prev) => ({ ...prev, ingredients: undefined }));
    }
  };

  const handleRemoveIngredient = (index: number) => {
    if (ingredients.length <= 1) {
      setIngredients([{ id: Date.now().toString(), name: '', amount: '1', unit: 'piece', category: 'produce' }]);
      return;
    }
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  // Steps Management
  const handleAddStep = () => {
    setSteps([...steps, '']);
  };

  const handleUpdateStep = (index: number, text: string) => {
    const updated = [...steps];
    updated[index] = text;
    setSteps(updated);
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 1) {
      setSteps(['']);
      return;
    }
    setSteps(steps.filter((_, i) => i !== index));
  };

  const handleMoveStep = (fromIndex: number, direction: 'up' | 'down') => {
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= steps.length) return;
    const updated = [...steps];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setSteps(updated);
  };

  // Validation
  const validate = (): boolean => {
    const errors: { title?: string; ingredients?: string } = {};

    if (!title.trim()) {
      errors.title = 'Recipe title is required.';
    }

    const validIngredients = ingredients.filter((ing) => ing.name.trim().length > 0);
    if (validIngredients.length === 0) {
      errors.ingredients = 'Please provide at least one valid ingredient name.';
    }

    setInlineErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save / Submit
  const handleSave = async () => {
    if (!validate()) return;
    if (!user) {
      Alert.alert('Authentication Required', 'Please log in to save recipes.');
      return;
    }

    try {
      setIsSaving(true);
      setInlineErrors({});

      const parsedPrep = parseInt(prepMinutes, 10) || 0;
      const parsedCook = parseInt(cookMinutes, 10) || 0;
      const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0);

      const cleanIngredients = ingredients
        .filter((ing) => ing.name.trim().length > 0)
        .map((ing, index) => ({
          name: ing.name.trim(),
          amount: ing.amount ? parseFloat(ing.amount) || null : null,
          unit: ing.unit || 'piece',
          category: ing.category || 'other',
          position: index,
        }));

      let finalImageUrl: string | null = imageUri;

      if (mode === 'create') {
        // 1. Create recipe row first to get its UUID
        const created = await createRecipe({
          title: title.trim(),
          description: description.trim() || null,
          image_url: null,
          prep_minutes: parsedPrep,
          cook_minutes: parsedCook,
          servings,
          difficulty,
          tags,
          steps: cleanSteps,
          ingredients: cleanIngredients,
        });

        // 2. Upload image to bucket under {user_id}/{recipe_id}.jpg if photo was selected
        if (imageUri && isNewLocalImage) {
          try {
            finalImageUrl = await uploadRecipeImage(imageUri, user.id, created.id);
            await updateRecipe(created.id, { image_url: finalImageUrl });
          } catch (uploadErr) {
            console.warn('Image upload error:', uploadErr);
          }
        }

        haptic.success();
        toast.success('Recipe created successfully!');
        router.replace(`/recipe/${created.id}` as any);
      } else if (mode === 'edit' && recipeId) {
        // If user picked a new local image, upload it
        if (imageUri && isNewLocalImage) {
          try {
            finalImageUrl = await uploadRecipeImage(imageUri, user.id, recipeId);
          } catch (uploadErr) {
            console.warn('Image upload error in edit:', uploadErr);
          }
        }

        await updateRecipe(recipeId, {
          title: title.trim(),
          description: description.trim() || null,
          image_url: finalImageUrl,
          prep_minutes: parsedPrep,
          cook_minutes: parsedCook,
          servings,
          difficulty,
          tags,
          steps: cleanSteps,
          ingredients: cleanIngredients,
        });

        haptic.success();
        toast.success('Recipe updated successfully!');
        router.replace(`/recipe/${recipeId}` as any);
      }
    } catch (err: any) {
      console.error('Save recipe error:', err);
      setInlineErrors({ general: err.message || 'Failed to save recipe. Please check connection and try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Delete
  const handleDelete = () => {
    if (!recipeId) return;

    const executeDelete = async () => {
      try {
        setIsDeleting(true);
        haptic.medium();
        await deleteRecipe(recipeId);
        toast.success('Recipe deleted');
        router.replace('/(tabs)/recipes' as any);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to delete recipe.');
      } finally {
        setIsDeleting(false);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to delete this recipe? This cannot be undone.')) {
        executeDelete();
      }
    } else {
      Alert.alert(
        'Delete Recipe',
        'Are you sure you want to delete this recipe? This cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: executeDelete },
        ]
      );
    }
  };

  if (isLoadingInitial) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading recipe data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      {/* Top Header */}
      <View style={[styles.topHeader, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="arrow-back" size={22} color={themeColors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
          {mode === 'create' ? 'Create New Recipe' : 'Edit Recipe'}
        </Text>
        <Button
          label={isSaving ? 'Saving...' : 'Save'}
          variant="primary"
          size="sm"
          loading={isSaving}
          disabled={isSaving}
          onPress={handleSave}
          style={styles.headerSaveBtn}
        />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, isWide && styles.scrollContentWide]}
        showsVerticalScrollIndicator={false}
      >
        {/* Error Alert Box */}
        {inlineErrors.general && (
          <View style={styles.generalErrorBanner}>
            <Ionicons name="alert-circle" size={20} color={colors.danger} />
            <Text style={styles.generalErrorText}>{inlineErrors.general}</Text>
          </View>
        )}

        {/* 1. Photo Picker Card */}
        <Card style={styles.sectionCard} interactive={false}>
          <Text style={[styles.sectionHeading, { color: themeColors.text }]}>Recipe Photo</Text>
          <Pressable
            onPress={handlePickImage}
            style={({ pressed }) => [
              styles.photoPickerBox,
              { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border },
              pressed && { opacity: 0.85 },
              Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
            ]}
          >
            {imageUri ? (
              <View style={styles.pickedImageWrapper}>
                <Image source={{ uri: imageUri }} style={styles.pickedImage} />
                <View style={styles.changePhotoOverlay}>
                  <Ionicons name="camera" size={16} color={colors.white} />
                  <Text style={styles.changePhotoText}>Change Photo</Text>
                </View>
              </View>
            ) : (
              <View style={styles.emptyPhotoBox}>
                <View style={[styles.cameraCircle, { backgroundColor: isDark ? '#3D2517' : '#FFF0E6' }]}>
                  <Ionicons name="camera-outline" size={28} color={themeColors.primary} />
                </View>
                <Text style={[styles.photoPickerLabel, { color: themeColors.text }]}>Upload Recipe Photo</Text>
                <Text style={[styles.photoPickerSublabel, { color: themeColors.muted }]}>
                  JPG, PNG up to 1024px width • Maximize appetizing detail
                </Text>
              </View>
            )}
          </Pressable>
        </Card>

        {/* 2. Basic Info (Title, Description, Times, Difficulty, Servings) */}
        <Card style={styles.sectionCard} interactive={false}>
          <Text style={[styles.sectionHeading, { color: themeColors.text }]}>Basic Information</Text>

          {/* Title */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: themeColors.text }]}>
              Recipe Title <Text style={styles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text },
                inlineErrors.title && styles.inputErrorBorder,
              ]}
              placeholder="e.g. Creamy Tuscan Garlic Chicken"
              placeholderTextColor={themeColors.muted}
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                if (inlineErrors.title) setInlineErrors((p) => ({ ...p, title: undefined }));
              }}
            />
            {inlineErrors.title && <Text style={styles.errorHelperText}>{inlineErrors.title}</Text>}
          </View>

          {/* Description */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Description</Text>
            <TextInput
              style={[
                styles.textInput,
                styles.textArea,
                { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text },
              ]}
              placeholder="Brief description of the flavors, cooking inspiration, and pairing ideas..."
              placeholderTextColor={themeColors.muted}
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* Prep & Cook Times */}
          <View style={styles.twoColumnRow}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Prep Time (mins)</Text>
              <View style={[styles.timeInputWrapper, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                <Ionicons name="time-outline" size={18} color={themeColors.muted} />
                <TextInput
                  style={[styles.timeTextInput, { color: themeColors.text }]}
                  placeholder="15"
                  placeholderTextColor={themeColors.muted}
                  keyboardType="number-pad"
                  value={prepMinutes}
                  onChangeText={setPrepMinutes}
                />
              </View>
            </View>

            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Cook Time (mins)</Text>
              <View style={[styles.timeInputWrapper, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                <Ionicons name="flame-outline" size={18} color={themeColors.muted} />
                <TextInput
                  style={[styles.timeTextInput, { color: themeColors.text }]}
                  placeholder="20"
                  placeholderTextColor={themeColors.muted}
                  keyboardType="number-pad"
                  value={cookMinutes}
                  onChangeText={setCookMinutes}
                />
              </View>
            </View>
          </View>

          {/* Servings Stepper */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Servings</Text>
            <View style={[styles.stepperContainer, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
              <Pressable
                onPress={() => setServings(Math.max(1, servings - 1))}
                style={[styles.stepperBtn, { backgroundColor: themeColors.surface }]}
              >
                <Ionicons name="remove" size={18} color={themeColors.text} />
              </Pressable>
              <View style={styles.stepperValueBox}>
                <Text style={[styles.stepperValueText, { color: themeColors.text }]}>{servings}</Text>
                <Text style={[styles.stepperUnitText, { color: themeColors.muted }]}>servings</Text>
              </View>
              <Pressable
                onPress={() => setServings(servings + 1)}
                style={[styles.stepperBtn, { backgroundColor: themeColors.surface }]}
              >
                <Ionicons name="add" size={18} color={themeColors.text} />
              </Pressable>
            </View>
          </View>

          {/* Difficulty Segmented Control */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Difficulty</Text>
            <View style={[styles.segmentedControl, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
              {(['easy', 'medium', 'hard'] as RecipeDifficulty[]).map((level) => {
                const isSelected = difficulty === level;
                return (
                  <Pressable
                    key={level}
                    onPress={() => setDifficulty(level)}
                    style={[
                      styles.segmentButton,
                      isSelected && styles.segmentButtonActive,
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentButtonText,
                        { color: themeColors.muted },
                        isSelected && styles.segmentButtonTextActive,
                      ]}
                    >
                      {level.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Tags */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Tags</Text>
            <View style={styles.tagsContainer}>
              {tags.map((tag) => (
                <View key={tag} style={[styles.tagChip, { backgroundColor: isDark ? '#3D2517' : '#FFF0E6', borderColor: isDark ? '#5C341F' : '#FFD7C2' }]}>
                  <Text style={[styles.tagChipText, { color: themeColors.primary }]}>{tag}</Text>
                  <Pressable onPress={() => handleRemoveTag(tag)} style={styles.tagRemoveBtn}>
                    <Ionicons name="close" size={14} color={themeColors.primary} />
                  </Pressable>
                </View>
              ))}
            </View>

            {/* Tag Input */}
            <View style={styles.addTagInputRow}>
              <TextInput
                style={[styles.addTagInput, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
                placeholder="Add custom tag (e.g. Keto, Grill)..."
                placeholderTextColor={themeColors.muted}
                value={tagInput}
                onChangeText={setTagInput}
                onSubmitEditing={() => handleAddTag(tagInput)}
              />
              <Button
                label="Add"
                variant="outline"
                size="sm"
                onPress={() => handleAddTag(tagInput)}
              />
            </View>

            {/* Quick Suggestions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickTagsScroll}>
              {QUICK_TAGS.filter((qt) => !tags.includes(qt)).map((qt) => (
                <Pressable
                  key={qt}
                  onPress={() => handleAddTag(qt)}
                  style={[styles.quickTagPill, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}
                >
                  <Ionicons name="add" size={12} color={themeColors.muted} />
                  <Text style={[styles.quickTagText, { color: themeColors.text }]}>{qt}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Card>

        {/* 3. Ingredients Section */}
        <Card style={styles.sectionCard} interactive={false}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionHeading, { color: themeColors.text }]}>
                Ingredients <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Text style={[styles.sectionSubheading, { color: themeColors.muted }]}>Include quantity and unit for shopping sync</Text>
            </View>
            <Button
              label="Add Ingredient"
              variant="outline"
              size="sm"
              onPress={handleAddIngredient}
              leftIcon={<Ionicons name="add" size={16} color={themeColors.primary} />}
            />
          </View>

          {inlineErrors.ingredients && (
            <Text style={styles.errorHelperText}>{inlineErrors.ingredients}</Text>
          )}

          <View style={styles.ingredientsListWrapper}>
            {ingredients.map((ing, index) => (
              <View key={ing.id} style={[styles.ingredientRowCard, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                <View style={styles.ingredientMainRow}>
                  {/* Ingredient Name */}
                  <TextInput
                    style={[styles.textInput, styles.ingredientNameInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                    placeholder={`Ingredient ${index + 1} (e.g. Olive Oil)`}
                    placeholderTextColor={themeColors.muted}
                    value={ing.name}
                    onChangeText={(val) => handleUpdateIngredient(index, 'name', val)}
                  />

                  {/* Amount */}
                  <TextInput
                    style={[styles.textInput, styles.ingredientAmountInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                    placeholder="Qty"
                    placeholderTextColor={themeColors.muted}
                    keyboardType="numeric"
                    value={ing.amount}
                    onChangeText={(val) => handleUpdateIngredient(index, 'amount', val)}
                  />

                  {/* Delete Button */}
                  <Pressable
                    onPress={() => handleRemoveIngredient(index)}
                    style={styles.rowDeleteBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>

                {/* Unit & Category Selectors */}
                <View style={styles.selectorsRow}>
                  {/* Unit Selector Chips */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                    <View style={styles.unitPillsWrapper}>
                      <Text style={[styles.rowSublabel, { color: themeColors.muted }]}>Unit:</Text>
                      {COMMON_UNITS.map((unit) => {
                        const isSelected = ing.unit.toLowerCase() === unit;
                        return (
                          <Pressable
                            key={unit}
                            onPress={() => handleUpdateIngredient(index, 'unit', unit)}
                            style={[
                              styles.smallPill,
                              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                              isSelected && styles.smallPillSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.smallPillText,
                                { color: themeColors.text },
                                isSelected && styles.smallPillTextSelected,
                              ]}
                            >
                              {unit}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>

                  {/* Category Dropdown/Pills */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1, marginTop: 4 }}>
                    <View style={styles.unitPillsWrapper}>
                      <Text style={[styles.rowSublabel, { color: themeColors.muted }]}>Category:</Text>
                      {COMMON_CATEGORIES.map((cat) => {
                        const isSelected = ing.category.toLowerCase() === cat;
                        return (
                          <Pressable
                            key={cat}
                            onPress={() => handleUpdateIngredient(index, 'category', cat)}
                            style={[
                              styles.smallPill,
                              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                              isSelected && styles.smallPillCategorySelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.smallPillText,
                                { color: themeColors.text },
                                isSelected && styles.smallPillTextSelected,
                              ]}
                            >
                              {cat}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              </View>
            ))}
          </View>
        </Card>

        {/* 4. Numbered Steps Section */}
        <Card style={styles.sectionCard} interactive={false}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionHeading, { color: themeColors.text }]}>Cooking Steps</Text>
              <Text style={[styles.sectionSubheading, { color: themeColors.muted }]}>Add instructions and reorder steps easily</Text>
            </View>
            <Button
              label="Add Step"
              variant="outline"
              size="sm"
              onPress={handleAddStep}
              leftIcon={<Ionicons name="add" size={16} color={themeColors.primary} />}
            />
          </View>

          <View style={styles.stepsListWrapper}>
            {steps.map((step, index) => (
              <View key={index} style={[styles.stepRowCard, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                <View style={styles.stepHeaderRow}>
                  <View style={styles.stepNumberBadge}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={[styles.stepLabel, { color: themeColors.text }]}>Step {index + 1}</Text>

                  {/* Reorder Buttons */}
                  <View style={styles.reorderActions}>
                    <Pressable
                      onPress={() => handleMoveStep(index, 'up')}
                      disabled={index === 0}
                      style={[styles.reorderBtn, index === 0 && { opacity: 0.3 }]}
                    >
                      <Ionicons name="arrow-up" size={16} color={themeColors.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleMoveStep(index, 'down')}
                      disabled={index === steps.length - 1}
                      style={[styles.reorderBtn, index === steps.length - 1 && { opacity: 0.3 }]}
                    >
                      <Ionicons name="arrow-down" size={16} color={themeColors.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleRemoveStep(index)}
                      style={[styles.reorderBtn, { marginLeft: 4 }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>

                <TextInput
                  style={[styles.textInput, styles.stepTextArea, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                  placeholder={`Describe step ${index + 1} (e.g. Sauté garlic until golden brown)...`}
                  placeholderTextColor={themeColors.muted}
                  multiline
                  numberOfLines={2}
                  value={step}
                  onChangeText={(val) => handleUpdateStep(index, val)}
                />
              </View>
            ))}
          </View>
        </Card>

        {/* 5. Bottom Action Buttons */}
        <View style={styles.bottomButtonsWrapper}>
          <Button
            label={isSaving ? 'Saving Recipe...' : mode === 'create' ? 'Create Recipe' : 'Update Recipe'}
            variant="primary"
            size="lg"
            loading={isSaving}
            disabled={isSaving}
            onPress={handleSave}
            style={styles.mainSaveBtn}
          />

          {mode === 'edit' && (
            <Button
              label={isDeleting ? 'Deleting...' : 'Delete Recipe'}
              variant="outline"
              size="md"
              loading={isDeleting}
              disabled={isDeleting || isSaving}
              onPress={handleDelete}
              style={styles.deleteBtn}
              textStyle={{ color: colors.danger }}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  headerSaveBtn: {
    minWidth: 70,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 120,
    gap: spacing.md,
  },
  scrollContentWide: {
    maxWidth: 820,
    alignSelf: 'center',
    width: '100%',
  },
  generalErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  generalErrorText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: colors.danger,
    fontWeight: typography.weights.medium,
  },
  sectionCard: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  sectionHeading: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  sectionSubheading: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  requiredStar: {
    color: colors.danger,
  },
  photoPickerBox: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.surfaceVariant,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPhotoBox: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  cameraCircle: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  photoPickerLabel: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  photoPickerSublabel: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
    textAlign: 'center',
  },
  pickedImageWrapper: {
    width: '100%',
    height: 220,
    position: 'relative',
  },
  pickedImage: {
    width: '100%',
    height: '100%',
  },
  changePhotoOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(45, 35, 30, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: borderRadius.full,
  },
  changePhotoText: {
    color: colors.white,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  fieldGroup: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    outlineStyle: 'none' as any,
  },
  inputErrorBorder: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  errorHelperText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.danger,
    marginTop: 4,
    fontWeight: typography.weights.medium,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timeInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    gap: spacing.sm,
  },
  timeTextInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    outlineStyle: 'none' as any,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 220,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  stepperBtn: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  stepperValueBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    color: colors.text,
  },
  stepperUnitText: {
    fontSize: typography.sizes.xs - 2,
    color: colors.muted,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentButtonActive: {
    backgroundColor: colors.primary,
  },
  segmentButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.muted,
  },
  segmentButtonTextActive: {
    color: colors.white,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.xs,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0E6',
    borderWidth: 1,
    borderColor: '#FFD7C2',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  tagChipText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  tagRemoveBtn: {
    padding: 2,
  },
  addTagInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  addTagInput: {
    flex: 1,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes.xs + 1,
    height: 38,
    color: colors.text,
    outlineStyle: 'none' as any,
  },
  quickTagsScroll: {
    marginTop: spacing.sm,
  },
  quickTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginRight: 6,
  },
  quickTagText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
  },
  ingredientsListWrapper: {
    gap: spacing.sm,
  },
  ingredientRowCard: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ingredientMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ingredientNameInput: {
    flex: 2,
    height: 40,
    backgroundColor: colors.surface,
  },
  ingredientAmountInput: {
    width: 65,
    height: 40,
    backgroundColor: colors.surface,
  },
  rowDeleteBtn: {
    padding: spacing.xs,
  },
  selectorsRow: {
    marginTop: spacing.xs,
    gap: 2,
  },
  unitPillsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowSublabel: {
    fontSize: typography.sizes.xs - 2,
    color: colors.muted,
    fontWeight: typography.weights.bold,
    marginRight: 4,
    textTransform: 'uppercase',
  },
  smallPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallPillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  smallPillCategorySelected: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  smallPillText: {
    fontSize: typography.sizes.xs - 2,
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  smallPillTextSelected: {
    color: colors.white,
  },
  stepsListWrapper: {
    gap: spacing.sm,
  },
  stepRowCard: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: colors.white,
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
  },
  stepLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.text,
    flex: 1,
  },
  reorderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reorderBtn: {
    padding: 3,
  },
  stepTextArea: {
    minHeight: 60,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
  },
  bottomButtonsWrapper: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  mainSaveBtn: {
    width: '100%',
  },
  deleteBtn: {
    width: '100%',
    borderColor: colors.danger,
  },
});
