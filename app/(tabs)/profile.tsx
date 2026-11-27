import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Switch,
  useWindowDimensions,
  Platform,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { colors as staticColors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/store/auth';
import { seedGlobalRecipes, SeedProgress, SeedResult } from '@/lib/seedData';
import { useAppTheme, ThemeMode } from '@/store/theme';
import { useTourStore } from '@/store/tour';
import { isDemoUser, resetDemoData } from '@/lib/demoData';
import { toast } from '@/store/toast';
import { haptic } from '@/lib/haptics';
import {
  playAlertSound,
  SOUND_OPTIONS,
  SoundOption,
  AlertSoundType,
} from '@/lib/soundAlerts';
import {
  UserProfile,
  UserCountry,
  HealthFocus,
  SugarPreference,
  SpiceLevel,
  BodyConditionMetrics,
} from '@/types';

// Preset Avatar choices categorized by Male, Female, and Non-Binary
const PRESET_AVATARS = [
  // Male Avatars
  {
    id: 'male-chef',
    label: 'Male Chef',
    emoji: '👨‍🍳',
    gender: 'male' as const,
    url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'male-casual',
    label: 'Male Explorer',
    emoji: '🧑',
    gender: 'male' as const,
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'male-athlete',
    label: 'Male Athlete',
    emoji: '🏋️‍♂️',
    gender: 'male' as const,
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
  },
  // Female Avatars
  {
    id: 'female-chef',
    label: 'Female Chef',
    emoji: '👩‍🍳',
    gender: 'female' as const,
    url: 'https://images.unsplash.com/photo-1583394293214-28ded15ee548?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'female-casual',
    label: 'Female Gourmet',
    emoji: '👩',
    gender: 'female' as const,
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'female-wellness',
    label: 'Female Wellness Chef',
    emoji: '🥗',
    gender: 'female' as const,
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
  },
  // Non-binary / Other Avatars
  {
    id: 'nonbinary-chef',
    label: 'Non-Binary Chef',
    emoji: '🧑‍🍳',
    gender: 'other' as const,
    url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'nonbinary-creative',
    label: 'Culinary Artist',
    emoji: '🎨',
    gender: 'other' as const,
    url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'nonbinary-dessert',
    label: 'Pastry & Dessert Artist',
    emoji: '🍰',
    gender: 'other' as const,
    url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=400&q=80',
  },
];

// Available Countries for Regional Cuisines
const AVAILABLE_COUNTRIES: UserCountry[] = [
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'GLOBAL', name: 'International / Fusion', flag: '🌍' },
];

// Health & Dietary Options
const HEALTH_FOCUS_OPTIONS: HealthFocus[] = [
  'Healthy & Clean',
  'Balanced',
  'Comfort & Indulgent',
];

const SUGAR_PREFERENCE_OPTIONS: SugarPreference[] = [
  'Low-Sugar',
  'Balanced',
  'High-Sugar / Sweet Tooth',
];

const DIETARY_OPTIONS = [
  'Mediterranean',
  'High-Protein',
  'Low-Carb',
  'Keto',
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Paleo',
  'Pescatarian',
];

const ALLERGY_OPTIONS = [
  'Peanuts',
  'Shellfish',
  'Tree Nuts',
  'Dairy',
  'Eggs',
  'Soy',
  'Wheat / Gluten',
  'Fish',
  'Sesame',
];

const SPICE_LEVEL_OPTIONS: SpiceLevel[] = [
  'Mild (No Heat)',
  'Medium (Warm)',
  'Spicy (Hot)',
  'Extra Hot (Fiery)',
];

const INGREDIENTS_TO_CONSUME_OPTIONS = [
  'Leafy Greens & Broccoli',
  'Lean Chicken & Fish',
  'Whole Grains & Oats',
  'Avocados & Olive Oil',
  'Fresh Berries & Citrus',
  'Legumes & Chickpeas',
  'Nuts & Chia Seeds',
  'High-Protein Yogurt',
  'Organic Tofu & Tempeh',
  'Fermented Kimchi & Kombucha',
];

const INGREDIENTS_TO_AVOID_OPTIONS = [
  'Refined White Sugar',
  'Deep Fried Foods',
  'Excess Sodium & MSG',
  'Processed Deli Meats',
  'Artificial Sweeteners',
  'Trans Fats & Shortening',
  'High-Fructose Corn Syrup',
  'Refined White Flour',
];

const BODY_STATUS_OPTIONS: BodyConditionMetrics['status'][] = [
  'Fit & Active',
  'Athletic & Lean',
  'Balanced Lifestyle',
  'Nutrition Recovery',
  'Strength & Bulking',
];

const ACTIVITY_LEVEL_OPTIONS: BodyConditionMetrics['activityLevel'][] = [
  'Sedentary',
  'Moderate',
  'Active',
  'Very Active',
];

export default function ProfileScreen() {
  const { width } = useWindowDimensions();
  const { user, updateUserProfile, loadUserProfile } = useAppStore();
  const { user: authUser, signOut } = useAuthStore();
  const { mode: themeMode, setThemeMode, colors, isDark } = useAppTheme();

  // Load persistent user profile on mount
  useEffect(() => {
    loadUserProfile();
  }, []);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [prepRemindersEnabled, setPrepRemindersEnabled] = useState(true);
  const [metricUnits, setMetricUnits] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  // Active Modals
  const [editProfileModalVisible, setEditProfileModalVisible] = useState(false);
  const [healthDietModalVisible, setHealthDietModalVisible] = useState(false);
  const [foodLevelModalVisible, setFoodLevelModalVisible] = useState(false);
  const [bodyConditionModalVisible, setBodyConditionModalVisible] = useState(false);
  const [countryPickerModalVisible, setCountryPickerModalVisible] = useState(false);

  // Notification Alert Sounds
  const [prepAlertSound, setPrepAlertSound] = useState<AlertSoundType>(
    user.notificationSounds?.dailyMealPrep || 'kitchen-bell'
  );
  const [weeklyAlertSound, setWeeklyAlertSound] = useState<AlertSoundType>(
    user.notificationSounds?.weeklyMealPlan || 'dinner-chime'
  );
  const [soundModalVisible, setSoundModalVisible] = useState(false);
  const [soundModalTarget, setSoundModalTarget] = useState<'prep' | 'weekly'>('prep');

  const getSoundOption = (id: AlertSoundType): SoundOption => {
    return SOUND_OPTIONS.find((s) => s.id === id) || SOUND_OPTIONS[0];
  };

  useEffect(() => {
    if (user.notificationSounds?.dailyMealPrep) {
      setPrepAlertSound(user.notificationSounds.dailyMealPrep);
    }
    if (user.notificationSounds?.weeklyMealPlan) {
      setWeeklyAlertSound(user.notificationSounds.weeklyMealPlan);
    }
  }, [user.notificationSounds]);

  // Profile Form State
  const [editName, setEditName] = useState(user.displayName || '');
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(user.avatarUrl || PRESET_AVATARS[0].url);
  const [customAvatarInput, setCustomAvatarInput] = useState('');
  const [selectedGender, setSelectedGender] = useState<'male' | 'female' | 'other'>(user.gender || 'male');
  const [avatarFilter, setAvatarFilter] = useState<'all' | 'male' | 'female' | 'other'>(user.gender || 'male');
  const [selectedCountry, setSelectedCountry] = useState<UserCountry>(
    user.country || AVAILABLE_COUNTRIES[3]
  );

  // Health & Dietary Form State
  const [selectedHealthFocus, setSelectedHealthFocus] = useState<HealthFocus>(
    user.healthFocus || 'Healthy & Clean'
  );
  const [selectedSugar, setSelectedSugar] = useState<SugarPreference>(
    user.sugarPreference || 'Low-Sugar'
  );
  const [selectedDiets, setSelectedDiets] = useState<string[]>(
    user.dietaryPreferences || ['Mediterranean', 'High-Protein']
  );
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(
    user.allergies || ['Peanuts', 'Shellfish']
  );

  // Food Level & Ingredients Form State
  const [selectedSpice, setSelectedSpice] = useState<SpiceLevel>(
    user.foodLevel?.spiceLevel || 'Medium (Warm)'
  );
  const [ingredientsToConsume, setIngredientsToConsume] = useState<string[]>(
    user.foodLevel?.ingredientsToConsume || [
      'Leafy Greens & Broccoli',
      'Lean Chicken & Fish',
      'Whole Grains & Oats',
    ]
  );
  const [ingredientsToAvoid, setIngredientsToAvoid] = useState<string[]>(
    user.foodLevel?.ingredientsToAvoid || ['Refined White Sugar', 'Deep Fried Foods']
  );

  // Body Condition Form State
  const [bodyStatus, setBodyStatus] = useState<BodyConditionMetrics['status']>(
    user.bodyCondition?.status || 'Fit & Active'
  );
  const [activityLevel, setActivityLevel] = useState<BodyConditionMetrics['activityLevel']>(
    user.bodyCondition?.activityLevel || 'Moderate'
  );
  const [calorieTarget, setCalorieTarget] = useState<number>(
    user.bodyCondition?.calorieTarget || user.calorieTarget || 2200
  );
  const [waterTargetMl, setWaterTargetMl] = useState<number>(
    user.bodyCondition?.waterTargetMl || 2500
  );
  const [proteinG, setProteinG] = useState<number>(
    user.bodyCondition?.macros?.proteinG || 140
  );
  const [carbsG, setCarbsG] = useState<number>(
    user.bodyCondition?.macros?.carbsG || 220
  );
  const [fatG, setFatG] = useState<number>(
    user.bodyCondition?.macros?.fatG || 65
  );

  const isDemo = isDemoUser(authUser?.email);

  const realName =
    user.displayName ||
    authUser?.user_metadata?.full_name ||
    authUser?.user_metadata?.name ||
    authUser?.email?.split('@')[0] ||
    'Chef Explorer';

  const realEmail = authUser?.email || user.email || 'chef@example.com';

  // Open Edit Profile Modal
  const openEditProfile = () => {
    const initialGender = user.gender || 'male';
    setEditName(user.displayName || realName);
    setSelectedAvatarUrl(user.avatarUrl || PRESET_AVATARS[0].url);
    setSelectedGender(initialGender);
    setAvatarFilter(initialGender);
    setSelectedCountry(user.country || AVAILABLE_COUNTRIES[3]);
    setEditProfileModalVisible(true);
  };

  // Save Profile Changes
  const handleSaveProfile = () => {
    const finalAvatar = customAvatarInput.trim() || selectedAvatarUrl;
    updateUserProfile({
      displayName: editName.trim() || 'Chef',
      avatarUrl: finalAvatar,
      gender: selectedGender,
      country: selectedCountry,
    });
    haptic.success();
    toast.success('Profile details and avatar updated!');
    setEditProfileModalVisible(false);
  };

  // Save Health & Dietary
  const handleSaveHealthDiet = () => {
    updateUserProfile({
      healthFocus: selectedHealthFocus,
      sugarPreference: selectedSugar,
      dietaryPreferences: selectedDiets,
      allergies: selectedAllergies,
    });
    haptic.success();
    toast.success('Health & nutrition preferences saved!');
    setHealthDietModalVisible(false);
  };

  // Save Food Level & Ingredients
  const handleSaveFoodLevel = () => {
    updateUserProfile({
      foodLevel: {
        spiceLevel: selectedSpice,
        ingredientsToConsume,
        ingredientsToAvoid,
      },
    });
    haptic.success();
    toast.success('Food spice level & ingredient targets saved!');
    setFoodLevelModalVisible(false);
  };

  // Save Body Condition & Calorie Target
  const handleSaveBodyCondition = () => {
    updateUserProfile({
      calorieTarget,
      bodyCondition: {
        status: bodyStatus,
        activityLevel,
        calorieTarget,
        waterTargetMl,
        macros: {
          proteinG,
          carbsG,
          fatG,
        },
      },
    });
    haptic.success();
    toast.success('Health condition & calorie targets updated!');
    setBodyConditionModalVisible(false);
  };

  const handleResetDemoData = async () => {
    if (!authUser?.id) return;

    const performReset = async () => {
      try {
        setIsResettingDemo(true);
        haptic.medium();
        await resetDemoData(authUser.id);
        toast.success('Demo data restored: 8 recipes, full week plan & grocery list!');
      } catch (err: any) {
        console.error('Failed to reset demo data:', err);
        Alert.alert('Error', err?.message || 'Could not reset demo data.');
      } finally {
        setIsResettingDemo(false);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (
        window.confirm(
          'Reset demo account? This will restore the 8 starter recipes, 7-day schedule, and shopping checklist.'
        )
      ) {
        await performReset();
      }
    } else {
      Alert.alert(
        'Reset Demo Data',
        'Restore the 8 starter recipes, 7-day meal schedule, and sample shopping items?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reset', style: 'destructive', onPress: performReset },
        ]
      );
    }
  };

  // Seed 94 Global Recipes, Desserts & Fresh Juices State
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedModalVisible, setSeedModalVisible] = useState(false);
  const [seedProgress, setSeedProgress] = useState<SeedProgress>({
    current: 0,
    total: 94,
    currentTitle: '',
  });
  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  const handleSeedGlobalRecipes = async () => {
    setIsSeeding(true);
    setSeedError(null);
    setSeedResult(null);
    setSeedProgress({ current: 0, total: 94, currentTitle: 'Preparing recipe database...' });
    setSeedModalVisible(true);

    try {
      const res = await seedGlobalRecipes((prog) => {
        setSeedProgress(prog);
      });
      setSeedResult(res);
    } catch (err: any) {
      console.error('[Profile] Seeding error:', err);
      setSeedError(err?.message || 'Failed to seed global recipes.');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSignOut = async () => {
    const performLogout = async () => {
      try {
        setLoggingOut(true);
        await signOut();
      } catch (err) {
        console.warn('Sign out failed:', err);
      } finally {
        setLoggingOut(false);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to log out of Recipe Planner?')) {
        await performLogout();
      }
    } else {
      Alert.alert('Log out', 'Are you sure you want to log out of Recipe Planner?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: performLogout },
      ]);
    }
  };

  const isDesktop = width >= 800;
  const currentCountry = user.country || AVAILABLE_COUNTRIES[3];
  const currentBody = {
    status: user.bodyCondition?.status || 'Fit & Active',
    activityLevel: user.bodyCondition?.activityLevel || 'Moderate',
    calorieTarget: user.bodyCondition?.calorieTarget || user.calorieTarget || 2200,
    waterTargetMl: user.bodyCondition?.waterTargetMl || 2500,
    macros: {
      proteinG: user.bodyCondition?.macros?.proteinG ?? 140,
      carbsG: user.bodyCondition?.macros?.carbsG ?? 220,
      fatG: user.bodyCondition?.macros?.fatG ?? 65,
    },
  };

  // Dynamic Theme Colors
  const themeBg = colors.background;
  const themeSurface = colors.surface;
  const themeText = colors.text;
  const themeMuted = colors.muted;
  const themeBorder = colors.border;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeBg }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.container, isDesktop && styles.containerWide]}
        showsVerticalScrollIndicator={false}
      >
        {/* ========================================================================= */}
        {/* Profile Card Header with Real User Info, Male Avatar & Country Selection */}
        {/* ========================================================================= */}
        <Card style={[styles.profileCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false}>
          <View style={styles.avatarRow}>
            <Pressable
              onPress={openEditProfile}
              style={styles.avatarWrapper}
              accessibilityLabel="Change profile picture"
            >
              <Image source={{ uri: user.avatarUrl || PRESET_AVATARS[0].url }} style={styles.avatar} />
              <View style={[styles.editBadgeCircle, { backgroundColor: colors.primary }]}>
                <Ionicons name="camera" size={14} color={staticColors.white} />
              </View>
            </Pressable>

            <View style={styles.profileTextCol}>
              <View style={styles.nameHeaderRow}>
                <Text style={[styles.displayName, { color: themeText }]}>{realName}</Text>
                <Pressable
                  onPress={openEditProfile}
                  style={[styles.miniEditBtn, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Ionicons name="pencil" size={12} color={colors.primary} />
                  <Text style={[styles.miniEditBtnText, { color: colors.primary }]}>Edit</Text>
                </Pressable>
              </View>

              <Text style={[styles.emailText, { color: themeMuted }]}>{realEmail}</Text>

              {/* Country Badge */}
              <Pressable
                onPress={() => setCountryPickerModalVisible(true)}
                style={[styles.countryBadge, { backgroundColor: colors.surfaceVariant, borderColor: themeBorder }]}
              >
                <Text style={styles.countryFlag}>{currentCountry.flag}</Text>
                <Text style={[styles.countryName, { color: themeText }]}>{currentCountry.name}</Text>
                <Ionicons name="chevron-down" size={12} color={themeMuted} style={{ marginLeft: 2 }} />
              </Pressable>

              {/* Health & Dietary Badges */}
              <View style={styles.dietaryPillsRow}>
                {user.healthFocus && (
                  <View style={[styles.dietaryPill, { backgroundColor: '#E8F5E9' }]}>
                    <Text style={[styles.dietaryPillText, { color: colors.success }]}>
                      🥗 {user.healthFocus}
                    </Text>
                  </View>
                )}
                {user.sugarPreference && (
                  <View style={[styles.dietaryPill, { backgroundColor: '#E0F2FE' }]}>
                    <Text style={[styles.dietaryPillText, { color: '#0369A1' }]}>
                      {user.sugarPreference === 'Low-Sugar' ? '🌿' : '🍩'} {user.sugarPreference}
                    </Text>
                  </View>
                )}
                {user.dietaryPreferences?.slice(0, 3).map((pref) => (
                  <View key={pref} style={styles.dietaryPill}>
                    <Text style={styles.dietaryPillText}>{pref}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </Card>

        {/* ========================================================================= */}
        {/* Person Health & Body Condition Card */}
        {/* ========================================================================= */}
        <View style={styles.settingsGroup}>
          <View style={styles.groupHeaderRow}>
            <Text style={[styles.groupHeader, { color: themeMuted }]}>Person Health &amp; Body Condition</Text>
            <Pressable onPress={() => setBodyConditionModalVisible(true)}>
              <Text style={styles.headerActionLink}>Update Target</Text>
            </Pressable>
          </View>

          <Card style={[styles.bodyConditionCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false}>
            {/* Status Header */}
            <View style={styles.bodyConditionHeader}>
              <View style={styles.bodyStatusRow}>
                <View style={[styles.bodyStatusBadge, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
                  <Ionicons name="fitness-outline" size={15} color="#B45309" />
                  <Text style={[styles.bodyStatusBadgeText, { color: '#B45309' }]}>
                    {currentBody.status}
                  </Text>
                </View>
                <View style={[styles.bodyActivityPill, { backgroundColor: colors.surfaceVariant }]}>
                  <Text style={[styles.bodyActivityPillText, { color: themeText }]}>
                    Activity: {currentBody.activityLevel}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setBodyConditionModalVisible(true)}
                style={styles.bodySettingsIconBtn}
              >
                <Ionicons name="options-outline" size={20} color={colors.primary} />
              </Pressable>
            </View>

            {/* Quick Metrics 3-Card Row */}
            <View style={styles.metricsRow}>
              <View style={[styles.metricBox, { backgroundColor: colors.surfaceVariant }]}>
                <Ionicons name="flame" size={20} color={colors.primary} />
                <Text style={[styles.metricValue, { color: themeText }]}>
                  {currentBody.calorieTarget}
                </Text>
                <Text style={[styles.metricLabel, { color: themeMuted }]}>kcal / day</Text>
              </View>

              <View style={[styles.metricBox, { backgroundColor: colors.surfaceVariant }]}>
                <Ionicons name="water" size={20} color="#0284C7" />
                <Text style={[styles.metricValue, { color: themeText }]}>
                  {(currentBody.waterTargetMl / 1000).toFixed(1)} L
                </Text>
                <Text style={[styles.metricLabel, { color: themeMuted }]}>Hydration</Text>
              </View>

              <View style={[styles.metricBox, { backgroundColor: colors.surfaceVariant }]}>
                <Ionicons name="restaurant" size={20} color={colors.success} />
                <Text style={[styles.metricValue, { color: themeText }]}>
                  {(user.foodLevel?.spiceLevel || 'Medium (Warm)').split(' ')[0]}
                </Text>
                <Text style={[styles.metricLabel, { color: themeMuted }]}>Spice Profile</Text>
              </View>
            </View>

            {/* Macronutrient Split Progress Bar */}
            <View style={styles.macrosSection}>
              <View style={styles.macroHeaderRow}>
                <Text style={[styles.macroSectionTitle, { color: themeText }]}>Daily Macronutrient Target</Text>
                <Text style={[styles.macroTotalCals, { color: themeMuted }]}>
                  {currentBody.macros.proteinG * 4 + currentBody.macros.carbsG * 4 + currentBody.macros.fatG * 9} kcal
                </Text>
              </View>

              <View style={styles.macroBarTrack}>
                <View
                  style={[
                    styles.macroBarSegment,
                    { backgroundColor: '#0284C7', flex: currentBody.macros.proteinG * 4 },
                  ]}
                />
                <View
                  style={[
                    styles.macroBarSegment,
                    { backgroundColor: '#F59E0B', flex: currentBody.macros.carbsG * 4 },
                  ]}
                />
                <View
                  style={[
                    styles.macroBarSegment,
                    { backgroundColor: colors.success, flex: currentBody.macros.fatG * 9 },
                  ]}
                />
              </View>

              <View style={styles.macroLegendRow}>
                <View style={styles.macroLegendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#0284C7' }]} />
                  <Text style={[styles.legendText, { color: themeText }]}>
                    Protein: <Text style={{ fontWeight: 'bold' }}>{currentBody.macros.proteinG}g</Text>
                  </Text>
                </View>

                <View style={styles.macroLegendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                  <Text style={[styles.legendText, { color: themeText }]}>
                    Carbs: <Text style={{ fontWeight: 'bold' }}>{currentBody.macros.carbsG}g</Text>
                  </Text>
                </View>

                <View style={styles.macroLegendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                  <Text style={[styles.legendText, { color: themeText }]}>
                    Healthy Fats: <Text style={{ fontWeight: 'bold' }}>{currentBody.macros.fatG}g</Text>
                  </Text>
                </View>
              </View>
            </View>

            <Button
              label="Adjust Health &amp; Body Metrics"
              variant="outline"
              size="sm"
              onPress={() => setBodyConditionModalVisible(true)}
              leftIcon={<Ionicons name="barbell-outline" size={16} color={colors.primary} />}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>

        {/* Phase 8: Demo Account Card (visible only when logged in as demo account) */}
        {isDemo && (
          <View style={styles.settingsGroup}>
            <Text style={[styles.groupHeader, { color: themeMuted }]}>Interactive Demo Account</Text>
            <Card style={[styles.demoCard, { backgroundColor: themeSurface, borderColor: '#C8E6C9' }]} interactive={false}>
              <View style={styles.testDbContent}>
                <View style={[styles.testDbIconWrapper, { backgroundColor: '#E8F5E9' }]}>
                  <Ionicons name="sparkles" size={24} color={colors.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.demoBadgeRow}>
                    <Text style={[styles.testDbTitle, { color: themeText }]}>Client Demo Mode</Text>
                    <View style={styles.demoActiveBadge}>
                      <Text style={styles.demoActiveBadgeText}>Active</Text>
                    </View>
                  </View>
                  <Text style={[styles.testDbDesc, { color: themeMuted }]}>
                    You are exploring with the client demo account. Reset at any time to restore the 8 starter recipes, 7-day meal schedule, and shopping checklist.
                  </Text>
                </View>
              </View>
              <Button
                label={isResettingDemo ? 'Restoring Demo Data...' : 'Reset Demo Data'}
                variant="outline"
                size="md"
                loading={isResettingDemo}
                disabled={isResettingDemo}
                onPress={handleResetDemoData}
                leftIcon={<Ionicons name="refresh" size={18} color={colors.primary} />}
                style={{ marginTop: spacing.md }}
              />
            </Card>
          </View>
        )}

        {/* Global Recipes Seeder (94 World Recipes, Desserts & Fresh Juices) */}
        <View style={styles.settingsGroup}>
          <Text style={[styles.groupHeader, { color: themeMuted }]}>Global Culinary Expansion (94 Recipes)</Text>
          <Card style={[styles.seedCard, { backgroundColor: themeSurface, borderColor: '#CCE0FF' }]} interactive={false}>
            <View style={styles.testDbContent}>
              <View style={[styles.testDbIconWrapper, { backgroundColor: '#EBF5FF' }]}>
                <Ionicons name="earth" size={24} color="#0066CC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.testDbTitle, { color: themeText }]}>94 World Recipes, Desserts &amp; Fresh Juices</Text>
                <Text style={[styles.testDbDesc, { color: themeMuted }]}>
                  Add 94 curated recipes across 7 global cuisines, decadent desserts, and cold-pressed fresh juices with full ingredient amounts, categories, and instructions.
                </Text>
                <View style={styles.cuisinePillsRow}>
                  {['🇮🇳 Indian', '🇯🇵 Japanese', '🇨🇳 Chinese', '🇮🇹 Italian', '🇩🇪 German', '🇺🇸 USA', '🇬🇧 UK', '✨ Fusion', '🍰 Desserts', '🥤 Fresh Juices'].map((c) => (
                    <View key={c} style={[styles.cuisineMiniPill, { backgroundColor: colors.surfaceVariant }]}>
                      <Text style={[styles.cuisineMiniPillText, { color: themeText }]}>{c}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
            <Button
              label={isSeeding ? `Seeding Recipes (${seedProgress.current}/${seedProgress.total})...` : 'Seed 94 World Recipes & Juices'}
              variant="primary"
              size="md"
              loading={isSeeding}
              disabled={isSeeding}
              onPress={handleSeedGlobalRecipes}
              leftIcon={<Ionicons name="cloud-upload" size={18} color={staticColors.white} />}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={[styles.statCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false} elevation="subtle">
            <Text style={styles.statEmoji}>📖</Text>
            <Text style={[styles.statNumber, { color: themeText }]}>{user.stats?.recipesSaved || 28}</Text>
            <Text style={[styles.statLabel, { color: themeMuted }]}>Recipes Saved</Text>
          </Card>
          <Card style={[styles.statCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false} elevation="subtle">
            <Text style={styles.statEmoji}>📅</Text>
            <Text style={[styles.statNumber, { color: themeText }]}>{user.stats?.daysPlanned || 7}</Text>
            <Text style={[styles.statLabel, { color: themeMuted }]}>Days Planned</Text>
          </Card>
          <Card style={[styles.statCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false} elevation="subtle">
            <Text style={styles.statEmoji}>🍳</Text>
            <Text style={[styles.statNumber, { color: themeText }]}>{user.stats?.mealsCooked || 42}</Text>
            <Text style={[styles.statLabel, { color: themeMuted }]}>Meals Cooked</Text>
          </Card>
        </View>

        {/* ========================================================================= */}
        {/* Interactive Food & Nutrition Preferences */}
        {/* ========================================================================= */}
        <View style={styles.settingsGroup}>
          <Text style={[styles.groupHeader, { color: themeMuted }]}>Food &amp; Nutrition Preferences</Text>
          <Card style={[styles.settingsCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false}>
            {/* Dietary & Health Preferences Row */}
            <SettingRow
              icon="nutrition-outline"
              title="Health &amp; Dietary Preferences"
              subtitle={`${user.healthFocus || 'Healthy'} • ${user.sugarPreference || 'Low-Sugar'} • ${user.dietaryPreferences?.join(', ') || 'Mediterranean'}`}
              hasChevron
              onPress={() => {
                setSelectedHealthFocus(user.healthFocus || 'Healthy & Clean');
                setSelectedSugar(user.sugarPreference || 'Low-Sugar');
                setSelectedDiets(user.dietaryPreferences || ['Mediterranean']);
                setSelectedAllergies(user.allergies || []);
                setHealthDietModalVisible(true);
              }}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            {/* Food Level & Target Ingredients Row */}
            <SettingRow
              icon="flame-outline"
              title="Spice Level &amp; Ingredient Goals"
              subtitle={`Spice: ${user.foodLevel?.spiceLevel || 'Medium'} • Goals: ${user.foodLevel?.ingredientsToConsume?.length || 4} priority foods`}
              hasChevron
              onPress={() => {
                setSelectedSpice(user.foodLevel?.spiceLevel || 'Medium (Warm)');
                setIngredientsToConsume(user.foodLevel?.ingredientsToConsume || INGREDIENTS_TO_CONSUME_OPTIONS.slice(0, 3));
                setIngredientsToAvoid(user.foodLevel?.ingredientsToAvoid || INGREDIENTS_TO_AVOID_OPTIONS.slice(0, 2));
                setFoodLevelModalVisible(true);
              }}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            {/* Daily Calorie Target Row */}
            <SettingRow
              icon="speedometer-outline"
              title="Daily Calorie Target"
              subtitle={`${currentBody.calorieTarget} kcal / day (${currentBody.activityLevel} activity)`}
              hasChevron
              onPress={() => setBodyConditionModalVisible(true)}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            {/* Country / Cuisine Region Row */}
            <SettingRow
              icon="globe-outline"
              title="Country &amp; Cuisine Preferences"
              subtitle={`${currentCountry.flag} ${currentCountry.name} (Primary regional recipes)`}
              hasChevron
              onPress={() => setCountryPickerModalVisible(true)}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            {/* Measurement Units */}
            <SettingRow
              icon="scale-outline"
              title="Measurement Units"
              subtitle={metricUnits ? 'Metric (g, ml, kg)' : 'Imperial (oz, lbs, cups)'}
              rightElement={
                <Switch
                  value={metricUnits}
                  onValueChange={setMetricUnits}
                  trackColor={{ false: themeBorder, true: colors.primary }}
                  thumbColor={staticColors.white}
                />
              }
              textColor={themeText}
              subtitleColor={themeMuted}
            />
          </Card>
        </View>

        {/* Settings Group: Notifications */}
        <View style={styles.settingsGroup}>
          <Text style={[styles.groupHeader, { color: themeMuted }]}>Notifications &amp; Reminders</Text>
          <Card style={[styles.settingsCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false}>
            <SettingRow
              icon="alarm-outline"
              title="Daily Meal Prep Reminders"
              subtitle="Alerts 1 hour before scheduled meal times"
              rightElement={
                <Switch
                  value={prepRemindersEnabled}
                  onValueChange={setPrepRemindersEnabled}
                  trackColor={{ false: themeBorder, true: colors.primary }}
                  thumbColor={staticColors.white}
                />
              }
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            {prepRemindersEnabled && (
              <View style={[styles.soundSubRow, { backgroundColor: isDark ? '#251F1C' : '#FFF9F5', borderColor: themeBorder }]}>
                <View style={styles.soundLabelCol}>
                  <Text style={[styles.soundSubtitleLabel, { color: themeMuted }]}>Alert Sound</Text>
                  <Pressable
                    onPress={() => {
                      setSoundModalTarget('prep');
                      setSoundModalVisible(true);
                      haptic.selection();
                    }}
                    style={({ pressed }) => [
                      styles.soundPickerTrigger,
                      { backgroundColor: isDark ? '#332A24' : '#FFF0E6', borderColor: colors.primary },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={styles.soundEmojiBadge}>{getSoundOption(prepAlertSound).emoji}</Text>
                    <Text style={[styles.soundNameBadge, { color: colors.primary }]}>
                      {getSoundOption(prepAlertSound).label}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.primary} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => {
                    playAlertSound(prepAlertSound);
                    haptic.selection();
                    toast.info(`Playing ${getSoundOption(prepAlertSound).label} 🛎️`);
                  }}
                  style={({ pressed }) => [
                    styles.soundTestBtn,
                    { backgroundColor: colors.primary },
                    pressed && { opacity: 0.8 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Test Daily Meal Prep Alert Sound"
                >
                  <Ionicons name="volume-high" size={16} color={staticColors.white} />
                  <Text style={styles.soundTestBtnText}>Test Sound</Text>
                </Pressable>
              </View>
            )}
            <SettingDivider borderColor={themeBorder} />
            <SettingRow
              icon="notifications-outline"
              title="Weekly Meal Plan Suggestion"
              subtitle="Every Sunday at 6:00 PM"
              rightElement={
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: themeBorder, true: colors.primary }}
                  thumbColor={staticColors.white}
                />
              }
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            {notificationsEnabled && (
              <View style={[styles.soundSubRow, { backgroundColor: isDark ? '#251F1C' : '#FFF9F5', borderColor: themeBorder }]}>
                <View style={styles.soundLabelCol}>
                  <Text style={[styles.soundSubtitleLabel, { color: themeMuted }]}>Alert Sound</Text>
                  <Pressable
                    onPress={() => {
                      setSoundModalTarget('weekly');
                      setSoundModalVisible(true);
                      haptic.selection();
                    }}
                    style={({ pressed }) => [
                      styles.soundPickerTrigger,
                      { backgroundColor: isDark ? '#332A24' : '#FFF0E6', borderColor: colors.primary },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={styles.soundEmojiBadge}>{getSoundOption(weeklyAlertSound).emoji}</Text>
                    <Text style={[styles.soundNameBadge, { color: colors.primary }]}>
                      {getSoundOption(weeklyAlertSound).label}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.primary} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => {
                    playAlertSound(weeklyAlertSound);
                    haptic.selection();
                    toast.info(`Playing ${getSoundOption(weeklyAlertSound).label} 🔔`);
                  }}
                  style={({ pressed }) => [
                    styles.soundTestBtn,
                    { backgroundColor: colors.primary },
                    pressed && { opacity: 0.8 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Test Weekly Meal Plan Alert Sound"
                >
                  <Ionicons name="volume-high" size={16} color={staticColors.white} />
                  <Text style={styles.soundTestBtnText}>Test Sound</Text>
                </Pressable>
              </View>
            )}
          </Card>
        </View>

        {/* ========================================================================= */}
        {/* Settings Group: App & Account (with dynamic Auto / Dark / Light Theme) */}
        {/* ========================================================================= */}
        <View style={styles.settingsGroup}>
          <Text style={[styles.groupHeader, { color: themeMuted }]}>App &amp; Account</Text>
          <Card style={[styles.settingsCard, { backgroundColor: themeSurface, borderColor: themeBorder }]} interactive={false}>
            {/* App Theme / Appearance Toggle */}
            <View style={styles.themeRow}>
              <View style={styles.themeIconCircle}>
                <Ionicons
                  name={themeMode === 'dark' ? 'moon' : themeMode === 'light' ? 'sunny' : 'phone-portrait'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={styles.themeInfoCol}>
                <Text style={[styles.settingTitle, { color: themeText }]}>Theme Mode</Text>
                <Text style={[styles.settingSubtitle, { color: themeMuted }]}>
                  {themeMode === 'system' ? 'System (Auto)' : themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </Text>
              </View>
              <View style={[styles.themePillsContainer, { backgroundColor: colors.surfaceVariant }]}>
                {(['system', 'light', 'dark'] as ThemeMode[]).map((tMode) => {
                  const isSelected = themeMode === tMode;
                  return (
                    <Pressable
                      key={tMode}
                      onPress={() => {
                        haptic.selection();
                        setThemeMode(tMode);
                      }}
                      style={[
                        styles.themePillBtn,
                        isSelected && styles.themePillBtnActive,
                        Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Switch theme to ${tMode}`}
                    >
                      <Ionicons
                        name={
                          tMode === 'system'
                            ? 'phone-portrait-outline'
                            : tMode === 'light'
                            ? 'sunny-outline'
                            : 'moon-outline'
                        }
                        size={12}
                        color={isSelected ? staticColors.white : themeMuted}
                      />
                      <Text
                        style={[
                          styles.themePillBtnText,
                          { color: isSelected ? staticColors.white : themeMuted },
                          isSelected && styles.themePillBtnTextActive,
                        ]}
                      >
                        {tMode === 'system' ? 'Auto' : tMode.charAt(0).toUpperCase() + tMode.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <SettingDivider borderColor={themeBorder} />

            {/* Replay Guided Tour */}
            <SettingRow
              icon="compass-outline"
              title="Replay Guided Tour"
              subtitle="Walk through all 4 key features with interactive tour"
              hasChevron
              onPress={() => {
                haptic.selection();
                useTourStore.getState().startTour();
              }}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            <SettingRow
              icon="cloud-upload-outline"
              title="Grocery Store Integrations"
              subtitle="Sync with Instacart, Walmart, Amazon Fresh"
              hasChevron
              onPress={() => toast.info('Grocery Store Sync is configured and ready.')}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            <SettingRow
              icon="help-circle-outline"
              title="Help &amp; Documentation"
              subtitle="Frequently asked questions and guides"
              hasChevron
              onPress={() => toast.info('Help Center & Documentation is available online.')}
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            <SettingRow
              icon="information-circle-outline"
              title="App Version"
              subtitle="1.0.0 (Phase 8 Polish &amp; Interactive Demo)"
              textColor={themeText}
              subtitleColor={themeMuted}
            />
            <SettingDivider borderColor={themeBorder} />

            {/* Working Log out row */}
            <SettingRow
              icon="log-out-outline"
              title={loggingOut ? 'Signing out...' : 'Log out'}
              subtitle={`Signed in as ${realEmail}`}
              isDestructive
              onPress={handleSignOut}
              rightElement={
                loggingOut ? (
                  <ActivityIndicator size="small" color={colors.danger} />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={colors.danger} />
                )
              }
              textColor={themeText}
              subtitleColor={themeMuted}
            />
          </Card>
        </View>
      </ScrollView>

      {/* ========================================================================= */}
      {/* 1. EDIT PROFILE & AVATAR MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={editProfileModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditProfileModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setEditProfileModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Edit Personal Information</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  Customize your name, profile avatar, and gender identity
                </Text>
              </View>
              <Pressable
                onPress={() => setEditProfileModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
              {/* Display Name Input */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Display Name</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Enter your name or chef handle"
                  placeholderTextColor={themeMuted}
                  style={[styles.textInput, { backgroundColor: colors.surfaceVariant, color: themeText, borderColor: themeBorder }]}
                />
              </View>

              {/* Gender Selection with Automatic Matching Avatar Switching */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Gender Identity</Text>
                <View style={styles.chipRow}>
                  {[
                    { key: 'male', label: 'Male 👨' },
                    { key: 'female', label: 'Female 👩' },
                    { key: 'other', label: 'Non-binary / Other 🌟' },
                  ].map((g) => {
                    const isSelected = selectedGender === g.key;
                    return (
                      <Pressable
                        key={g.key}
                        onPress={() => {
                          haptic.selection();
                          const nextGender = g.key as 'male' | 'female' | 'other';
                          setSelectedGender(nextGender);
                          setAvatarFilter(nextGender);
                          // Auto-switch avatar to the corresponding gender avatar
                          const matchingAvatar = PRESET_AVATARS.find((a) => a.gender === nextGender);
                          if (matchingAvatar) {
                            setSelectedAvatarUrl(matchingAvatar.url);
                            setCustomAvatarInput('');
                          }
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {g.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Avatar Picker (categorized by gender with filter tabs) */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Choose Profile Avatar</Text>
                <Text style={[styles.formHelperText, { color: themeMuted, marginBottom: spacing.xs }]}>
                  Select from chef avatars tailored for male, female, and non-binary chefs
                </Text>

                {/* Avatar Category Tabs */}
                <View style={[styles.chipRow, { marginBottom: spacing.sm }]}>
                  {[
                    { key: 'all', label: 'All Avatars' },
                    { key: 'male', label: 'Male 👨' },
                    { key: 'female', label: 'Female 👩' },
                    { key: 'other', label: 'Non-binary 🌟' },
                  ].map((tab) => {
                    const isTabActive = avatarFilter === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        onPress={() => {
                          haptic.selection();
                          setAvatarFilter(tab.key as any);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isTabActive && { backgroundColor: colors.primary, borderColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isTabActive && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {tab.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.avatarGrid}>
                  {(avatarFilter === 'all'
                    ? PRESET_AVATARS
                    : PRESET_AVATARS.filter((av) => av.gender === avatarFilter)
                  ).map((av) => {
                    const isSelected = selectedAvatarUrl === av.url;
                    return (
                      <Pressable
                        key={av.id}
                        onPress={() => {
                          haptic.selection();
                          setSelectedAvatarUrl(av.url);
                          setCustomAvatarInput('');
                        }}
                        style={[
                          styles.avatarOptionCard,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { borderColor: colors.primary, borderWidth: 2 },
                        ]}
                      >
                        <Image source={{ uri: av.url }} style={styles.avatarOptionImg} />
                        <Text style={[styles.avatarOptionLabel, { color: themeText }]}>{av.label}</Text>
                        <Text style={styles.avatarOptionEmoji}>{av.emoji}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Custom Image URL Option */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Or Custom Image URL</Text>
                <TextInput
                  value={customAvatarInput}
                  onChangeText={(val) => {
                    setCustomAvatarInput(val);
                    if (val.trim()) setSelectedAvatarUrl(val.trim());
                  }}
                  placeholder="https://example.com/avatar.jpg"
                  placeholderTextColor={themeMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.textInput, { backgroundColor: colors.surfaceVariant, color: themeText, borderColor: themeBorder }]}
                />
              </View>

              {/* Selected Country Preview in Profile Form */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Country &amp; Cuisine Origin</Text>
                <Pressable
                  onPress={() => {
                    setEditProfileModalVisible(false);
                    setCountryPickerModalVisible(true);
                  }}
                  style={[styles.countrySelectBox, { backgroundColor: colors.surfaceVariant, borderColor: themeBorder }]}
                >
                  <Text style={styles.countrySelectFlag}>{selectedCountry.flag}</Text>
                  <Text style={[styles.countrySelectName, { color: themeText }]}>{selectedCountry.name}</Text>
                  <Ionicons name="chevron-forward" size={18} color={themeMuted} />
                </Pressable>
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                onPress={() => setEditProfileModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save Profile"
                variant="primary"
                size="md"
                onPress={handleSaveProfile}
                leftIcon={<Ionicons name="checkmark" size={18} color={staticColors.white} />}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* 2. HEALTH & DIETARY PREFERENCES MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={healthDietModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setHealthDietModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setHealthDietModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Health &amp; Dietary Preferences</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  Set healthy/comfort focus, sugar level, and restrictions
                </Text>
              </View>
              <Pressable
                onPress={() => setHealthDietModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
              {/* Health Focus (Healthy vs Comfort/Unhealthy) */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Nutrition Philosophy</Text>
                <View style={styles.chipRow}>
                  {HEALTH_FOCUS_OPTIONS.map((focus) => {
                    const isSelected = selectedHealthFocus === focus;
                    return (
                      <Pressable
                        key={focus}
                        onPress={() => {
                          haptic.selection();
                          setSelectedHealthFocus(focus);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {focus === 'Healthy & Clean' ? '🥗 ' : focus === 'Comfort & Indulgent' ? '🍔 ' : '⚖️ '}
                          {focus}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Sugar Preference (Low-Sugar vs High-Sugar) */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Sugar &amp; Sweetness Preference</Text>
                <View style={styles.chipRow}>
                  {SUGAR_PREFERENCE_OPTIONS.map((sugar) => {
                    const isSelected = selectedSugar === sugar;
                    return (
                      <Pressable
                        key={sugar}
                        onPress={() => {
                          haptic.selection();
                          setSelectedSugar(sugar);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: '#0284C7', borderColor: '#0284C7' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {sugar === 'Low-Sugar' ? '🌿 ' : sugar === 'High-Sugar / Sweet Tooth' ? '🍩 ' : '⚖️ '}
                          {sugar}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Dietary Lifestyles */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Dietary Frameworks</Text>
                <View style={styles.chipRow}>
                  {DIETARY_OPTIONS.map((diet) => {
                    const isSelected = selectedDiets.includes(diet);
                    return (
                      <Pressable
                        key={diet}
                        onPress={() => {
                          haptic.selection();
                          setSelectedDiets((prev) =>
                            isSelected ? prev.filter((d) => d !== diet) : [...prev, diet]
                          );
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.success, borderColor: colors.success },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {isSelected ? '✓ ' : ''}{diet}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Allergens & Sensitivities */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Allergies &amp; Avoidances</Text>
                <View style={styles.chipRow}>
                  {ALLERGY_OPTIONS.map((allergy) => {
                    const isSelected = selectedAllergies.includes(allergy);
                    return (
                      <Pressable
                        key={allergy}
                        onPress={() => {
                          haptic.selection();
                          setSelectedAllergies((prev) =>
                            isSelected ? prev.filter((a) => a !== allergy) : [...prev, allergy]
                          );
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.danger, borderColor: colors.danger },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {isSelected ? '🚫 ' : ''}{allergy}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                onPress={() => setHealthDietModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save Preferences"
                variant="primary"
                size="md"
                onPress={handleSaveHealthDiet}
                leftIcon={<Ionicons name="checkmark" size={18} color={staticColors.white} />}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* 3. FOOD LEVEL & TARGET INGREDIENTS MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={foodLevelModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFoodLevelModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFoodLevelModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Food Level &amp; Ingredients</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  Customize your desired spice level and ingredients to consume
                </Text>
              </View>
              <Pressable
                onPress={() => setFoodLevelModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
              {/* Spice Tolerance Level */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Spice Tolerance Level</Text>
                <View style={styles.chipRow}>
                  {SPICE_LEVEL_OPTIONS.map((spice) => {
                    const isSelected = selectedSpice === spice;
                    return (
                      <Pressable
                        key={spice}
                        onPress={() => {
                          haptic.selection();
                          setSelectedSpice(spice);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: '#EA580C', borderColor: '#EA580C' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          🌶️ {spice}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Priority Ingredients to Consume */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Ingredients You Want to Consume</Text>
                <Text style={[styles.formHelperText, { color: themeMuted }]}>
                  Tap to prioritize these foods in recipe recommendations
                </Text>
                <View style={styles.chipRow}>
                  {INGREDIENTS_TO_CONSUME_OPTIONS.map((ing) => {
                    const isSelected = ingredientsToConsume.includes(ing);
                    return (
                      <Pressable
                        key={ing}
                        onPress={() => {
                          haptic.selection();
                          setIngredientsToConsume((prev) =>
                            isSelected ? prev.filter((i) => i !== ing) : [...prev, ing]
                          );
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.success, borderColor: colors.success },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {isSelected ? '✓ ' : '+ '}{ing}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Ingredients to Avoid or Minimize */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Ingredients You Want to Limit</Text>
                <Text style={[styles.formHelperText, { color: themeMuted }]}>
                  Foods to avoid or minimize in your weekly meal schedule
                </Text>
                <View style={styles.chipRow}>
                  {INGREDIENTS_TO_AVOID_OPTIONS.map((ing) => {
                    const isSelected = ingredientsToAvoid.includes(ing);
                    return (
                      <Pressable
                        key={ing}
                        onPress={() => {
                          haptic.selection();
                          setIngredientsToAvoid((prev) =>
                            isSelected ? prev.filter((i) => i !== ing) : [...prev, ing]
                          );
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.danger, borderColor: colors.danger },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          {isSelected ? '✕ ' : ''}{ing}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                onPress={() => setFoodLevelModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save Food Levels"
                variant="primary"
                size="md"
                onPress={handleSaveFoodLevel}
                leftIcon={<Ionicons name="checkmark" size={18} color={staticColors.white} />}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. BODY CONDITION & CALORIE TARGET MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={bodyConditionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBodyConditionModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setBodyConditionModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Body Condition &amp; Nutrition Target</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  Customize your fitness state, calories, water, and macros
                </Text>
              </View>
              <Pressable
                onPress={() => setBodyConditionModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
              {/* Body Condition Status */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Body Condition Status</Text>
                <View style={styles.chipRow}>
                  {BODY_STATUS_OPTIONS.map((status) => {
                    const isSelected = bodyStatus === status;
                    return (
                      <Pressable
                        key={status}
                        onPress={() => {
                          haptic.selection();
                          setBodyStatus(status);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: '#B45309', borderColor: '#B45309' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          ⚡ {status}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Activity Level */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Weekly Physical Activity</Text>
                <View style={styles.chipRow}>
                  {ACTIVITY_LEVEL_OPTIONS.map((act) => {
                    const isSelected = activityLevel === act;
                    return (
                      <Pressable
                        key={act}
                        onPress={() => {
                          haptic.selection();
                          setActivityLevel(act);
                        }}
                        style={[
                          styles.chipBtn,
                          { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                          isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipBtnText,
                            { color: themeText },
                            isSelected && { color: staticColors.white, fontWeight: '700' },
                          ]}
                        >
                          🏃 {act}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Daily Calorie Target Stepper */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Daily Calorie Target</Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => {
                      haptic.selection();
                      setCalorieTarget((prev) => Math.max(1200, prev - 100));
                    }}
                    style={[styles.stepperBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="remove" size={20} color={themeText} />
                  </Pressable>

                  <View style={styles.stepperValueCol}>
                    <Text style={[styles.stepperValueText, { color: colors.primary }]}>{calorieTarget}</Text>
                    <Text style={[styles.stepperUnitText, { color: themeMuted }]}>kcal / day</Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      haptic.selection();
                      setCalorieTarget((prev) => Math.min(4500, prev + 100));
                    }}
                    style={[styles.stepperBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="add" size={20} color={themeText} />
                  </Pressable>
                </View>

                {/* Quick Calorie Presets */}
                <View style={[styles.chipRow, { marginTop: spacing.sm }]}>
                  {[1800, 2000, 2200, 2500, 2800].map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => {
                        haptic.selection();
                        setCalorieTarget(c);
                      }}
                      style={[
                        styles.miniPresetPill,
                        { backgroundColor: colors.surfaceVariant },
                        calorieTarget === c && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniPresetText,
                          { color: calorieTarget === c ? staticColors.white : themeText },
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Water Target */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Hydration Target (Daily Water)</Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => {
                      haptic.selection();
                      setWaterTargetMl((prev) => Math.max(1000, prev - 250));
                    }}
                    style={[styles.stepperBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="remove" size={20} color={themeText} />
                  </Pressable>

                  <View style={styles.stepperValueCol}>
                    <Text style={[styles.stepperValueText, { color: '#0284C7' }]}>
                      {(waterTargetMl / 1000).toFixed(1)} L
                    </Text>
                    <Text style={[styles.stepperUnitText, { color: themeMuted }]}>
                      {Math.round(waterTargetMl / 250)} glasses of water
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      haptic.selection();
                      setWaterTargetMl((prev) => Math.min(6000, prev + 250));
                    }}
                    style={[styles.stepperBtn, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Ionicons name="add" size={20} color={themeText} />
                  </Pressable>
                </View>
              </View>

              {/* Macro Sliders / Steppers */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.formLabel, { color: themeText }]}>Macronutrient Grams</Text>
                <View style={styles.macroSteppersGrid}>
                  {/* Protein */}
                  <View style={[styles.macroStepperBox, { backgroundColor: colors.surfaceVariant }]}>
                    <Text style={[styles.macroStepperTitle, { color: '#0284C7' }]}>Protein</Text>
                    <View style={styles.macroStepperActionRow}>
                      <Pressable
                        onPress={() => setProteinG((p) => Math.max(40, p - 5))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="remove" size={14} color={themeText} />
                      </Pressable>
                      <Text style={[styles.macroStepperGram, { color: themeText }]}>{proteinG}g</Text>
                      <Pressable
                        onPress={() => setProteinG((p) => Math.min(300, p + 5))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="add" size={14} color={themeText} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Carbs */}
                  <View style={[styles.macroStepperBox, { backgroundColor: colors.surfaceVariant }]}>
                    <Text style={[styles.macroStepperTitle, { color: '#F59E0B' }]}>Carbs</Text>
                    <View style={styles.macroStepperActionRow}>
                      <Pressable
                        onPress={() => setCarbsG((c) => Math.max(30, c - 10))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="remove" size={14} color={themeText} />
                      </Pressable>
                      <Text style={[styles.macroStepperGram, { color: themeText }]}>{carbsG}g</Text>
                      <Pressable
                        onPress={() => setCarbsG((c) => Math.min(500, c + 10))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="add" size={14} color={themeText} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Fat */}
                  <View style={[styles.macroStepperBox, { backgroundColor: colors.surfaceVariant }]}>
                    <Text style={[styles.macroStepperTitle, { color: colors.success }]}>Fats</Text>
                    <View style={styles.macroStepperActionRow}>
                      <Pressable
                        onPress={() => setFatG((f) => Math.max(20, f - 5))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="remove" size={14} color={themeText} />
                      </Pressable>
                      <Text style={[styles.macroStepperGram, { color: themeText }]}>{fatG}g</Text>
                      <Pressable
                        onPress={() => setFatG((f) => Math.min(200, f + 5))}
                        style={styles.macroMiniBtn}
                      >
                        <Ionicons name="add" size={14} color={themeText} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                onPress={() => setBodyConditionModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save Target"
                variant="primary"
                size="md"
                onPress={handleSaveBodyCondition}
                leftIcon={<Ionicons name="checkmark" size={18} color={staticColors.white} />}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* 5. COUNTRY & REGION PICKER MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={countryPickerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCountryPickerModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setCountryPickerModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Select Country &amp; Cuisine</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  Choose your regional culinary heritage and preferences
                </Text>
              </View>
              <Pressable
                onPress={() => setCountryPickerModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
              <View style={styles.countryListCol}>
                {AVAILABLE_COUNTRIES.map((cty) => {
                  const isSelected = currentCountry.code === cty.code;
                  return (
                    <Pressable
                      key={cty.code}
                      onPress={() => {
                        haptic.selection();
                        setSelectedCountry(cty);
                        updateUserProfile({ country: cty });
                        toast.success(`Country changed to ${cty.flag} ${cty.name}!`);
                        setCountryPickerModalVisible(false);
                      }}
                      style={[
                        styles.countryRowBtn,
                        { backgroundColor: colors.surfaceVariant, borderColor: themeBorder },
                        isSelected && { borderColor: colors.primary, borderWidth: 1.5 },
                      ]}
                    >
                      <Text style={styles.countryListFlag}>{cty.flag}</Text>
                      <Text style={[styles.countryListName, { color: themeText }]}>{cty.name}</Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <Button
                label="Done"
                variant="primary"
                size="md"
                onPress={() => setCountryPickerModalVisible(false)}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* Seed Global Recipes Modal */}
      {/* ========================================================================= */}
      <Modal
        visible={seedModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isSeeding) setSeedModalVisible(false);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            if (!isSeeding) setSeedModalVisible(false);
          }}
        >
          <Pressable style={[styles.modalSheet, { backgroundColor: themeSurface }]} onPress={(e) => e.stopPropagation()}>
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleCol}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Global Recipe &amp; Beverage Seeder</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  {isSeeding ? 'Seeding 94 curated recipes into Supabase...' : 'Seeding Summary'}
                </Text>
              </View>
              {!isSeeding && (
                <Pressable
                  onPress={() => setSeedModalVisible(false)}
                  style={styles.closeIconBtn}
                >
                  <Ionicons name="close" size={20} color={themeMuted} />
                </Pressable>
              )}
            </View>

            {seedError && (
              <View style={styles.errorAlertCard}>
                <Ionicons name="alert-circle" size={22} color={colors.danger} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorAlertTitle}>Seeding Error</Text>
                  <Text style={styles.errorAlertDesc}>{seedError}</Text>
                </View>
              </View>
            )}

            {isSeeding && (
              <View style={styles.seedingProgressBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.seedingCurrentTitle, { color: themeText }]}>
                  {seedProgress.currentTitle || 'Inserting recipes...'}
                </Text>
                <Text style={[styles.seedingCounterText, { color: themeMuted }]}>
                  {seedProgress.current} of {seedProgress.total} recipes processed
                </Text>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.surfaceVariant }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        backgroundColor: colors.primary,
                        width: `${Math.round(
                          (seedProgress.current / Math.max(seedProgress.total, 1)) * 100
                        )}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {!isSeeding && seedResult && (
              <View style={styles.allSuccessCard}>
                <Text style={styles.allSuccessEmoji}>🌍</Text>
                <Text style={styles.allSuccessTitle}>
                  {seedResult.inserted > 0 ? 'Recipes Successfully Seeded!' : 'All Recipes Already Present!'}
                </Text>
                <Text style={styles.allSuccessText}>
                  {seedResult.inserted > 0
                    ? `Added ${seedResult.inserted} world recipes with ingredients, categories, and instructions to your personal cookbook. (${seedResult.skipped} were already present)`
                    : `Your cookbook already has all ${seedResult.total} global recipes available!`}
                </Text>
                <Button
                  label="Done & View Recipes"
                  variant="primary"
                  size="md"
                  onPress={() => {
                    setSeedModalVisible(false);
                  }}
                  style={{ marginTop: spacing.lg }}
                />
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* Sound Selection Modal (Choose reminder alert chime) */}
      {/* ========================================================================= */}
      <Modal
        visible={soundModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSoundModalVisible(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, isDesktop && { justifyContent: 'center', alignItems: 'center' }]}
          onPress={() => setSoundModalVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, isDesktop && styles.modalSheetDesktop, { backgroundColor: themeSurface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeBorder }]} />

            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetTitle, { color: themeText }]}>Choose Alert Sound</Text>
                <Text style={[styles.sheetSubtitle, { color: themeMuted }]}>
                  {soundModalTarget === 'prep'
                    ? 'Daily Meal Prep Reminder Chime'
                    : 'Weekly Meal Plan Suggestion Chime'}
                </Text>
              </View>
              <Pressable
                onPress={() => setSoundModalVisible(false)}
                style={styles.closeIconBtn}
              >
                <Ionicons name="close" size={20} color={themeMuted} />
              </Pressable>
            </View>

            <View style={styles.soundOptionsList}>
              {SOUND_OPTIONS.map((opt) => {
                const currentSelected =
                  soundModalTarget === 'prep' ? prepAlertSound : weeklyAlertSound;
                const isSelected = currentSelected === opt.id;

                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      playAlertSound(opt.id);
                      haptic.selection();
                      if (soundModalTarget === 'prep') {
                        setPrepAlertSound(opt.id);
                        updateUserProfile({
                          notificationSounds: {
                            dailyMealPrep: opt.id,
                            weeklyMealPlan: weeklyAlertSound,
                          },
                        });
                      } else {
                        setWeeklyAlertSound(opt.id);
                        updateUserProfile({
                          notificationSounds: {
                            dailyMealPrep: prepAlertSound,
                            weeklyMealPlan: opt.id,
                          },
                        });
                      }
                      toast.success(`Sound set to ${opt.emoji} ${opt.label}`);
                    }}
                    style={[
                      styles.soundOptionCard,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? '#382B24' : '#FFF2EA')
                          : (isDark ? '#261F1B' : '#FBF9F6'),
                        borderColor: isSelected ? colors.primary : themeBorder,
                      },
                    ]}
                  >
                    <View style={styles.soundOptionLeft}>
                      <View
                        style={[
                          styles.soundEmojiCircle,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : (isDark ? '#3A3029' : '#EDE6DF'),
                          },
                        ]}
                      >
                        <Text style={styles.soundEmojiCircleText}>{opt.emoji}</Text>
                      </View>
                      <View style={styles.soundOptionTextCol}>
                        <View style={styles.soundOptionNameRow}>
                          <Text
                            style={[
                              styles.soundOptionTitle,
                              { color: themeText },
                              isSelected && { color: colors.primary, fontWeight: '700' },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          {isSelected && (
                            <View style={styles.soundActiveBadge}>
                              <Ionicons name="checkmark" size={12} color={staticColors.white} />
                              <Text style={styles.soundActiveBadgeText}>Active</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.soundOptionDesc, { color: themeMuted }]}>
                          {opt.description}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        playAlertSound(opt.id);
                        haptic.selection();
                        toast.info(`Playing ${opt.label} 🎶`);
                      }}
                      style={({ pressed }) => [
                        styles.soundListenBtn,
                        { borderColor: isSelected ? colors.primary : themeBorder },
                        pressed && { opacity: 0.7 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Listen to ${opt.label}`}
                    >
                      <Ionicons
                        name="volume-high"
                        size={18}
                        color={isSelected ? colors.primary : themeText}
                      />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: spacing.md }}>
              <Button
                label="Done"
                variant="primary"
                size="md"
                onPress={() => setSoundModalVisible(false)}
                style={{ width: '100%' }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  hasChevron?: boolean;
  rightElement?: React.ReactNode;
  isDestructive?: boolean;
  onPress?: () => void;
  textColor?: string;
  subtitleColor?: string;
}

function SettingRow({
  icon,
  title,
  subtitle,
  hasChevron = false,
  rightElement,
  isDestructive = false,
  onPress,
  textColor,
  subtitleColor,
}: SettingRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        pressed && styles.settingRowPressed,
        Platform.OS === 'web' && ({ cursor: onPress ? 'pointer' : 'default' } as any),
      ]}
    >
      <View
        style={[
          styles.settingIconCircle,
          isDestructive && { backgroundColor: '#FFEBEE' },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={isDestructive ? staticColors.danger : staticColors.primary}
        />
      </View>
      <View style={styles.settingTextContainer}>
        <Text
          style={[
            styles.settingTitle,
            textColor ? { color: textColor } : undefined,
            isDestructive && { color: staticColors.danger, fontWeight: '700' },
          ]}
        >
          {title}
        </Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, subtitleColor ? { color: subtitleColor } : undefined]}>
            {subtitle}
          </Text>
        )}
      </View>
      {rightElement}
      {hasChevron && (
        <Ionicons name="chevron-forward" size={18} color={subtitleColor || staticColors.muted} />
      )}
    </Pressable>
  );
}

function SettingDivider({ borderColor }: { borderColor?: string }) {
  return <View style={[styles.settingDivider, borderColor ? { backgroundColor: borderColor } : undefined]} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  container: {
    padding: spacing.md,
    paddingBottom: 140,
    gap: spacing.lg,
  },
  containerWide: {
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
  },
  profileCard: {
    padding: spacing.md,
    borderWidth: 1,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.full,
    borderWidth: 2.5,
    borderColor: staticColors.primary,
  },
  editBadgeCircle: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: staticColors.white,
  },
  profileTextCol: {
    flex: 1,
    minWidth: 140,
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  displayName: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    flexShrink: 1,
  },
  miniEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  miniEditBtnText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
  },
  emailText: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  countryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    marginTop: spacing.xs,
    borderWidth: 1,
  },
  countryFlag: {
    fontSize: 14,
  },
  countryName: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.semibold,
  },
  dietaryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: spacing.sm,
  },
  dietaryPill: {
    backgroundColor: '#FFF0E6',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: borderRadius.full,
  },
  dietaryPillText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: staticColors.primary,
  },

  // Health & Body Condition Card
  bodyConditionCard: {
    padding: spacing.md + 2,
    borderWidth: 1,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  headerActionLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: staticColors.primary,
  },
  bodyConditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  bodyStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  bodyStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  bodyStatusBadgeText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
  },
  bodyActivityPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  bodyActivityPillText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.medium,
  },
  bodySettingsIconBtn: {
    padding: 6,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricBox: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
  },
  metricLabel: {
    fontSize: typography.sizes.xs - 2,
    marginTop: 1,
    textAlign: 'center',
  },
  macrosSection: {
    marginTop: spacing.md,
    gap: 6,
  },
  macroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroSectionTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  macroTotalCals: {
    fontSize: typography.sizes.xs - 1,
  },
  macroBarTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    gap: 2,
  },
  macroBarSegment: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  macroLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  macroLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: typography.sizes.xs - 2,
  },

  // Test & Seeder Cards
  testDbCard: {
    padding: spacing.lg,
    borderWidth: 1.5,
  },
  seedCard: {
    padding: spacing.lg,
    borderWidth: 1.5,
  },
  cuisinePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: spacing.sm,
  },
  cuisineMiniPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  cuisineMiniPillText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.medium,
  },
  seedingProgressBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  seedingCurrentTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.semibold,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  seedingCounterText: {
    fontSize: typography.sizes.xs,
  },
  progressBarTrack: {
    width: '100%',
    height: 8,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  testDbContent: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  testDbIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testDbTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  testDbDesc: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
    lineHeight: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  statEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  statNumber: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
  },
  statLabel: {
    fontSize: typography.sizes.xs - 2,
    marginTop: 2,
    textAlign: 'center',
  },
  settingsGroup: {
    gap: spacing.xs + 2,
  },
  groupHeader: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingLeft: spacing.xs,
  },
  settingsCard: {
    padding: 0,
    overflow: 'hidden',
    borderWidth: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  settingRowPressed: {
    opacity: 0.8,
  },
  settingIconCircle: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.semibold,
  },
  settingSubtitle: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  settingDivider: {
    height: 1,
    marginLeft: 56,
  },

  // Modals Styling
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: borderRadius.full,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  modalHeaderTitleCol: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },
  sheetSubtitle: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  closeIconBtn: {
    padding: spacing.xs,
  },
  modalScrollBody: {
    maxHeight: 460,
    marginBottom: spacing.lg,
  },
  modalFooterActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  // Form Fields Inside Modals
  formFieldGroup: {
    marginBottom: spacing.lg,
  },
  formLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    marginBottom: 6,
  },
  formHelperText: {
    fontSize: typography.sizes.xs,
    marginBottom: 8,
  },
  textInput: {
    height: 48,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: typography.sizes.sm,
    borderWidth: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  chipBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  avatarOptionCard: {
    width: '30%',
    padding: 8,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  avatarOptionImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginBottom: 4,
  },
  avatarOptionLabel: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.semibold,
    textAlign: 'center',
  },
  avatarOptionEmoji: {
    position: 'absolute',
    top: 4,
    right: 4,
    fontSize: 12,
  },
  countrySelectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  countrySelectFlag: {
    fontSize: 20,
  },
  countrySelectName: {
    flex: 1,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },

  // Stepper Controls
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueCol: {
    alignItems: 'center',
  },
  stepperValueText: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
  },
  stepperUnitText: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  miniPresetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  miniPresetText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
  },
  macroSteppersGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  macroStepperBox: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  macroStepperTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    marginBottom: 4,
  },
  macroStepperActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroMiniBtn: {
    padding: 4,
  },
  macroStepperGram: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },

  // Country Picker Modal List
  countryListCol: {
    gap: spacing.sm,
  },
  countryRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  countryListFlag: {
    fontSize: 24,
  },
  countryListName: {
    flex: 1,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
  },

  // Error Card
  errorAlertCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: staticColors.dangerLight,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  errorAlertTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: staticColors.danger,
  },
  errorAlertDesc: {
    fontSize: typography.sizes.xs,
    color: staticColors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  migrationHintBox: {
    marginTop: spacing.sm,
    backgroundColor: staticColors.white,
    padding: spacing.sm,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: staticColors.border,
  },
  migrationHintText: {
    fontSize: typography.sizes.xs - 1,
    color: staticColors.text,
  },
  migrationPathText: {
    fontSize: typography.sizes.xs - 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: staticColors.primary,
    fontWeight: 'bold',
    marginTop: 2,
  },
  logsScrollView: {
    maxHeight: 320,
    marginBottom: spacing.lg,
  },
  logItem: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  logIconWrapper: {
    width: 24,
    alignItems: 'center',
    paddingTop: 2,
  },
  logTextCol: {
    flex: 1,
  },
  logStepTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  logStepDetails: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  allSuccessCard: {
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#C8E6C9',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginTop: spacing.md,
  },
  allSuccessEmoji: {
    fontSize: 32,
    marginBottom: spacing.xs,
  },
  allSuccessTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: staticColors.success,
  },
  allSuccessText: {
    fontSize: typography.sizes.xs,
    color: staticColors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  demoCard: {
    padding: spacing.lg,
    borderWidth: 1.5,
  },
  demoBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  demoActiveBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#A5D6A7',
  },
  demoActiveBadgeText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: staticColors.success,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  themeIconCircle: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeInfoCol: {
    flex: 1,
  },
  themePillsContainer: {
    flexDirection: 'row',
    borderRadius: borderRadius.full,
    padding: 3,
    gap: 2,
  },
  themePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  themePillBtnActive: {
    backgroundColor: staticColors.primary,
  },
  themePillBtnText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.medium,
  },
  themePillBtnTextActive: {
    fontWeight: typography.weights.bold,
  },
  soundSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    marginHorizontal: spacing.md,
  },
  soundLabelCol: {
    flexDirection: 'column',
    gap: 2,
    flex: 1,
  },
  soundSubtitleLabel: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  soundPickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginTop: 3,
  },
  soundEmojiBadge: {
    fontSize: 14,
  },
  soundNameBadge: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.bold,
  },
  soundTestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: spacing.xs + 3,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    marginLeft: spacing.sm,
  },
  soundTestBtnText: {
    color: staticColors.white,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  soundOptionsList: {
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  soundOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
  },
  soundOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
    marginRight: spacing.sm,
  },
  soundEmojiCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundEmojiCircleText: {
    fontSize: 20,
  },
  soundOptionTextCol: {
    flex: 1,
  },
  soundOptionNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  soundOptionTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.semibold,
  },
  soundActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: staticColors.primary,
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: borderRadius.full,
  },
  soundActiveBadgeText: {
    color: staticColors.white,
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
  },
  soundOptionDesc: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  soundListenBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalSheetDesktop: {
    maxWidth: 580,
    width: '100%',
    alignSelf: 'center',
    borderRadius: borderRadius.xl,
    marginVertical: 'auto',
  },
});
