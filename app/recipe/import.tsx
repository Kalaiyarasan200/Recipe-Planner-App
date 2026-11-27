import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { importRecipeFromUrl, transferRemoteImageToStorage, ImportedRecipe } from '@/lib/importRecipe';
import { createRecipe, updateRecipe } from '@/lib/db';
import { useAuthStore } from '@/store/auth';
import { RecipeDifficulty } from '@/types/database';
import { useAppTheme } from '@/store/theme';

const COMMON_UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'piece'];
const COMMON_CATEGORIES = ['produce', 'dairy', 'meat', 'pantry', 'frozen', 'other'];

interface EditableIngredient {
  id: string;
  name: string;
  amount: string;
  unit: string;
  category: string;
}

export default function ImportRecipeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user } = useAuthStore();
  const { colors: themeColors, isDark } = useAppTheme();
  const isWide = width > 768;

  // URL input state
  const [url, setUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Parsed recipe preview & editable fields
  const [imported, setImported] = useState<ImportedRecipe | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [cookMinutes, setCookMinutes] = useState('20');
  const [servings, setServings] = useState(2);
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>('medium');
  const [tags, setTags] = useState<string[]>(['Imported']);
  const [newTagInput, setNewTagInput] = useState('');
  const [ingredients, setIngredients] = useState<EditableIngredient[]>([]);
  const [steps, setSteps] = useState<string[]>([]);

  // Saving state
  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Paste from clipboard
  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.trim()) {
        setUrl(text.trim());
        setImportError(null);
      }
    } catch {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setUrl(text.trim());
          setImportError(null);
        }
      }
    }
  };

  // Import Recipe
  const handleImport = async () => {
    if (!url.trim()) {
      setImportError('Please enter or paste a recipe URL.');
      return;
    }

    try {
      setIsImporting(true);
      setImportError(null);

      const data = await importRecipeFromUrl(url.trim());
      setImported(data);

      // Populate editable fields
      setTitle(data.title || 'Imported Recipe');
      setDescription(data.description || '');
      setImageUrl(data.imageUrl || null);
      setPrepMinutes(String(data.prepMinutes || 15));
      setCookMinutes(String(data.cookMinutes || 20));
      setServings(data.servings || 2);
      setDifficulty(data.difficulty || 'medium');
      setTags(data.tags && data.tags.length > 0 ? data.tags : ['Imported']);

      setIngredients(
        (data.ingredients || []).map((ing, idx) => ({
          id: `${Date.now()}-${idx}`,
          name: ing.name,
          amount: ing.amount !== null ? String(ing.amount) : '',
          unit: ing.unit || 'piece',
          category: ing.category || 'other',
        }))
      );

      setSteps(data.steps && data.steps.length > 0 ? data.steps : []);
    } catch (err: any) {
      console.error('Import recipe failed:', err);
      setImportError(err?.message || 'Could not import recipe from this URL.');
    } finally {
      setIsImporting(false);
    }
  };

  // Add / Edit Ingredients
  const handleAddIngredient = () => {
    setIngredients([
      ...ingredients,
      {
        id: Date.now().toString(),
        name: '',
        amount: '1',
        unit: 'piece',
        category: 'produce',
      },
    ]);
  };

  const handleUpdateIngredient = (index: number, key: keyof EditableIngredient, val: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [key]: val };
    setIngredients(updated);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, idx) => idx !== index));
  };

  // Add / Edit Steps
  const handleAddStep = () => {
    setSteps([...steps, '']);
  };

  const handleUpdateStep = (index: number, val: string) => {
    const updated = [...steps];
    updated[index] = val;
    setSteps(updated);
  };

  const handleRemoveStep = (index: number) => {
    setSteps(steps.filter((_, idx) => idx !== index));
  };

  const handleReorderStep = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= steps.length) return;
    const updated = [...steps];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setSteps(updated);
  };

  // Add / Remove Tags
  const handleAddTag = () => {
    const clean = newTagInput.trim();
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Save to Supabase
  const handleSaveToRecipes = async () => {
    setValidationError(null);

    if (!title.trim()) {
      setValidationError('Recipe title cannot be empty.');
      return;
    }

    const validIngredients = ingredients.filter((ing) => ing.name.trim().length > 0);
    if (validIngredients.length === 0) {
      setValidationError('Please add at least one ingredient before saving.');
      return;
    }

    if (!user) {
      Alert.alert('Sign in required', 'Please log in to save recipes.');
      return;
    }

    try {
      setIsSaving(true);

      const parsedPrep = parseInt(prepMinutes, 10) || 0;
      const parsedCook = parseInt(cookMinutes, 10) || 0;
      const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0);

      const cleanIngredients = validIngredients.map((ing, idx) => ({
        name: ing.name.trim(),
        amount: ing.amount ? parseFloat(ing.amount) || null : null,
        unit: ing.unit || 'piece',
        category: ing.category || 'other',
        position: idx,
      }));

      // 1. Create recipe in database
      const created = await createRecipe({
        title: title.trim(),
        description: description.trim() || null,
        image_url: null, // will be updated with transferred image
        source_url: url.trim() || null,
        prep_minutes: parsedPrep,
        cook_minutes: parsedCook,
        servings,
        difficulty,
        tags,
        steps: cleanSteps,
        ingredients: cleanIngredients,
      });

      // 2. Download and save remote image into 'recipe-images' Supabase bucket
      if (imageUrl && imageUrl.startsWith('http')) {
        try {
          const storedImageUrl = await transferRemoteImageToStorage(
            imageUrl,
            user.id,
            created.id
          );
          if (storedImageUrl) {
            await updateRecipe(created.id, { image_url: storedImageUrl });
          }
        } catch (imgErr) {
          console.warn('[Import] Could not upload remote image to bucket:', imgErr);
        }
      }

      // 3. Navigate to detail screen
      router.replace(`/recipe/${created.id}` as any);
    } catch (err: any) {
      console.error('Failed to save imported recipe:', err);
      setValidationError(err?.message || 'Failed to save recipe. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.container, isWide && styles.containerWide]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name="arrow-back" size={24} color={themeColors.text} />
          </Pressable>
          <View style={styles.headerTitleGroup}>
            <Text style={[styles.title, { color: themeColors.text }]}>Import from Link</Text>
            <Text style={[styles.subtitle, { color: themeColors.muted }]}>
              Paste any recipe web link to automatically extract ingredients and steps.
            </Text>
          </View>
        </View>

        {/* URL Input Box */}
        <Card style={styles.urlCard} interactive={false}>
          <Text style={[styles.inputLabel, { color: themeColors.text }]}>Recipe Webpage URL</Text>
          <View style={[styles.urlInputRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <Ionicons name="link-outline" size={20} color={themeColors.muted} style={styles.urlIcon} />
            <TextInput
              placeholder="https://example.com/recipe/delicious-pasta"
              placeholderTextColor={themeColors.muted}
              value={url}
              onChangeText={(text) => {
                setUrl(text);
                setImportError(null);
              }}
              style={[styles.urlInput, { color: themeColors.text }]}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              clearButtonMode="while-editing"
            />
            <Pressable
              onPress={handlePaste}
              style={({ pressed }) => [styles.pasteButton, pressed && { opacity: 0.7 }]}
            >
              <Ionicons name="clipboard-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.pasteButtonText, { color: themeColors.primary }]}>Paste</Text>
            </Pressable>
          </View>

          {importError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.errorBannerText}>{importError}</Text>
            </View>
          )}

          <Button
            label={isImporting ? 'Extracting Recipe...' : 'Import Recipe'}
            variant="primary"
            size="lg"
            onPress={handleImport}
            disabled={isImporting || !url.trim()}
            loading={isImporting}
            leftIcon={<Ionicons name="download-outline" size={18} color={colors.white} />}
            style={styles.importSubmitButton}
          />
        </Card>

        {/* Loading Spinner */}
        {isImporting && (
          <View style={[styles.loadingBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <ActivityIndicator size="large" color={themeColors.primary} />
            <Text style={[styles.loadingBoxTitle, { color: themeColors.text }]}>Fetching and analyzing webpage...</Text>
            <Text style={[styles.loadingBoxSubtitle, { color: themeColors.muted }]}>
              Parsing JSON-LD schema, ingredients, and instructions.
            </Text>
          </View>
        )}

        {/* Recipe Preview & Editable Form */}
        {imported && !isImporting && (
          <View style={styles.previewContainer}>
            {/* Partial Info Warning Banner */}
            {imported.partial && (
              <View style={styles.partialNotice}>
                <Ionicons name="warning" size={22} color="#D97706" style={{ marginRight: spacing.sm }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.partialNoticeTitle}>Basic Info Only</Text>
                  <Text style={styles.partialNoticeText}>
                    We could only find basic info from this webpage. Please review and add your ingredients and cooking steps below before saving.
                  </Text>
                </View>
              </View>
            )}

            {/* Recipe Image Preview */}
            {imageUrl && (
              <Card style={styles.imagePreviewCard} interactive={false}>
                <Image source={{ uri: imageUrl }} style={styles.previewImage} resizeMode="cover" />
                <Pressable
                  onPress={() => setImageUrl(null)}
                  style={styles.removeImageBadge}
                >
                  <Ionicons name="close" size={16} color={colors.white} />
                </Pressable>
              </Card>
            )}

            {/* Editable Title & Description */}
            <Card style={styles.sectionCard} interactive={false}>
              <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Recipe Title *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Recipe Title"
                placeholderTextColor={themeColors.muted}
                style={[styles.textInput, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
              />

              <Text style={[styles.fieldLabel, { marginTop: spacing.md, color: themeColors.text }]}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Short description of this dish..."
                placeholderTextColor={themeColors.muted}
                multiline
                numberOfLines={3}
                style={[styles.textInput, styles.multilineInput, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
              />
            </Card>

            {/* Prep, Cook, Servings, Difficulty */}
            <Card style={styles.sectionCard} interactive={false}>
              <View style={styles.row}>
                <View style={styles.halfCol}>
                  <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Prep Time (mins)</Text>
                  <TextInput
                    value={prepMinutes}
                    onChangeText={setPrepMinutes}
                    keyboardType="number-pad"
                    style={[styles.textInput, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Cook Time (mins)</Text>
                  <TextInput
                    value={cookMinutes}
                    onChangeText={setCookMinutes}
                    keyboardType="number-pad"
                    style={[styles.textInput, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
                  />
                </View>
              </View>

              <View style={[styles.row, { marginTop: spacing.md }]}>
                {/* Servings Stepper */}
                <View style={styles.halfCol}>
                  <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Servings</Text>
                  <View style={[styles.stepperRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                    <Pressable
                      onPress={() => setServings(Math.max(1, servings - 1))}
                      style={styles.stepperButton}
                    >
                      <Ionicons name="remove" size={18} color={themeColors.text} />
                    </Pressable>
                    <Text style={[styles.stepperValue, { color: themeColors.text }]}>{servings}</Text>
                    <Pressable
                      onPress={() => setServings(servings + 1)}
                      style={styles.stepperButton}
                    >
                      <Ionicons name="add" size={18} color={themeColors.text} />
                    </Pressable>
                  </View>
                </View>

                {/* Difficulty Segmented */}
                <View style={styles.halfCol}>
                  <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Difficulty</Text>
                  <View style={[styles.difficultyRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                    {(['easy', 'medium', 'hard'] as const).map((diff) => (
                      <Pressable
                        key={diff}
                        onPress={() => setDifficulty(diff)}
                        style={[
                          styles.difficultyOption,
                          difficulty === diff && styles.difficultyOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.difficultyOptionText,
                            { color: themeColors.muted },
                            difficulty === diff && styles.difficultyOptionTextActive,
                          ]}
                        >
                          {diff.charAt(0).toUpperCase() + diff.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            </Card>

            {/* Tags */}
            <Card style={styles.sectionCard} interactive={false}>
              <Text style={[styles.fieldLabel, { color: themeColors.text }]}>Tags</Text>
              <View style={styles.tagsContainer}>
                {tags.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected
                    onPress={() => handleRemoveTag(t)}
                  />
                ))}
              </View>
              <View style={styles.tagInputRow}>
                <TextInput
                  value={newTagInput}
                  onChangeText={setNewTagInput}
                  placeholder="Add a custom tag..."
                  placeholderTextColor={themeColors.muted}
                  style={[styles.textInput, { flex: 1, backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border, color: themeColors.text }]}
                  onSubmitEditing={handleAddTag}
                />
                <Button label="Add" variant="outline" size="sm" onPress={handleAddTag} />
              </View>
            </Card>

            {/* Ingredients Section */}
            <Card style={styles.sectionCard} interactive={false}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
                  Ingredients ({ingredients.length}) *
                </Text>
                <Button
                  label="+ Add"
                  variant="outline"
                  size="sm"
                  onPress={handleAddIngredient}
                />
              </View>

              {ingredients.length === 0 ? (
                <Text style={[styles.emptyNote, { color: themeColors.muted }]}>
                  No ingredients listed. Tap "+ Add" to add ingredients.
                </Text>
              ) : (
                ingredients.map((ing, idx) => (
                  <View key={ing.id} style={[styles.ingredientRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                    {/* Amount */}
                    <TextInput
                      value={ing.amount}
                      onChangeText={(val) => handleUpdateIngredient(idx, 'amount', val)}
                      placeholder="Amt"
                      placeholderTextColor={themeColors.muted}
                      keyboardType="numeric"
                      style={[styles.amountInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                    />

                    {/* Unit Selector */}
                    <View style={styles.unitPickerWrapper}>
                      <TextInput
                        value={ing.unit}
                        onChangeText={(val) => handleUpdateIngredient(idx, 'unit', val)}
                        placeholder="unit"
                        placeholderTextColor={themeColors.muted}
                        style={[styles.unitInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                      />
                    </View>

                    {/* Ingredient Name */}
                    <TextInput
                      value={ing.name}
                      onChangeText={(val) => handleUpdateIngredient(idx, 'name', val)}
                      placeholder="Ingredient name (e.g., olive oil)"
                      placeholderTextColor={themeColors.muted}
                      style={[styles.ingredientNameInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                    />

                    {/* Remove Row Button */}
                    <Pressable
                      onPress={() => handleRemoveIngredient(idx)}
                      style={styles.removeRowButton}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </View>
                ))
              )}
            </Card>

            {/* Steps Section */}
            <Card style={styles.sectionCard} interactive={false}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
                  Instructions ({steps.length})
                </Text>
                <Button
                  label="+ Add Step"
                  variant="outline"
                  size="sm"
                  onPress={handleAddStep}
                />
              </View>

              {steps.length === 0 ? (
                <Text style={[styles.emptyNote, { color: themeColors.muted }]}>
                  No steps found. Tap "+ Add Step" to write cooking instructions.
                </Text>
              ) : (
                steps.map((stepText, idx) => (
                  <View key={`step-${idx}`} style={[styles.stepRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                    <View style={styles.stepNumberBadge}>
                      <Text style={styles.stepNumberText}>{idx + 1}</Text>
                    </View>

                    <TextInput
                      value={stepText}
                      onChangeText={(val) => handleUpdateStep(idx, val)}
                      placeholder={`Step ${idx + 1} instructions...`}
                      placeholderTextColor={themeColors.muted}
                      multiline
                      style={[styles.stepTextInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                    />

                    <View style={styles.stepActionsCol}>
                      <Pressable
                        onPress={() => handleReorderStep(idx, idx - 1)}
                        disabled={idx === 0}
                        style={[styles.stepActionBtn, idx === 0 && { opacity: 0.3 }]}
                      >
                        <Ionicons name="chevron-up" size={16} color={themeColors.text} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleReorderStep(idx, idx + 1)}
                        disabled={idx === steps.length - 1}
                        style={[
                          styles.stepActionBtn,
                          idx === steps.length - 1 && { opacity: 0.3 },
                        ]}
                      >
                        <Ionicons name="chevron-down" size={16} color={themeColors.text} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemoveStep(idx)}
                        style={styles.stepActionBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </Card>

            {/* Validation Error Banner */}
            {validationError && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.errorBannerText}>{validationError}</Text>
              </View>
            )}

            {/* Save Button */}
            <View style={styles.saveActionsRow}>
              <Button
                label="Cancel"
                variant="outline"
                size="lg"
                onPress={() => router.back()}
                style={{ flex: 1 }}
              />
              <Button
                label={isSaving ? 'Saving...' : 'Save to My Recipes'}
                variant="primary"
                size="lg"
                onPress={handleSaveToRecipes}
                loading={isSaving}
                leftIcon={<Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.md,
    paddingBottom: 120,
  },
  containerWide: {
    maxWidth: 780,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
    marginTop: 2,
  },
  headerTitleGroup: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.text,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    marginTop: 2,
  },
  urlCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  urlInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    height: 48,
  },
  urlIcon: {
    marginRight: spacing.xs,
  },
  urlInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.sizes.sm,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  pasteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF0E6',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  pasteButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  importSubmitButton: {
    marginTop: spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#FFEBEE',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  errorBannerText: {
    fontSize: typography.sizes.xs,
    color: colors.danger,
    flex: 1,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.xs,
  },
  loadingBoxTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.sm,
  },
  loadingBoxSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  previewContainer: {
    gap: spacing.md,
  },
  partialNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  partialNoticeTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: '#92400E',
    marginBottom: 2,
  },
  partialNoticeText: {
    fontSize: typography.sizes.xs,
    color: '#B45309',
    lineHeight: 18,
  },
  imagePreviewCard: {
    overflow: 'hidden',
    height: 200,
    padding: 0,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  removeImageBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: borderRadius.full,
    padding: 6,
  },
  sectionCard: {
    padding: spacing.lg,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  textInput: {
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfCol: {
    flex: 1,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    height: 44,
  },
  stepperButton: {
    paddingHorizontal: spacing.md,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.md,
    color: colors.text,
  },
  difficultyRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    height: 44,
    padding: 2,
  },
  difficultyOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.sm,
  },
  difficultyOptionActive: {
    backgroundColor: colors.primary,
  },
  difficultyOptionText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.muted,
  },
  difficultyOptionTextActive: {
    color: colors.white,
    fontWeight: typography.weights.bold,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  emptyNote: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    fontStyle: 'italic',
    paddingVertical: spacing.sm,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  amountInput: {
    width: 58,
    height: 42,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    textAlign: 'center',
    fontSize: typography.sizes.sm,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  unitPickerWrapper: {
    width: 64,
  },
  unitInput: {
    height: 42,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    textAlign: 'center',
    fontSize: typography.sizes.xs,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  ingredientNameInput: {
    flex: 1,
    height: 42,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  removeRowButton: {
    padding: spacing.xs,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stepNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  stepNumberText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  stepTextInput: {
    flex: 1,
    minHeight: 52,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.text,
    textAlignVertical: 'top',
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  stepActionsCol: {
    alignItems: 'center',
    gap: 2,
  },
  stepActionBtn: {
    padding: 3,
  },
  saveActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
