import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/store/auth';
import { useAppTheme } from '@/store/theme';

export interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

interface NavItem {
  name: string;
  path: string;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate }) => {
  const { shoppingItems, user: mockUser } = useAppStore();
  const { user: authUser } = useAuthStore();
  const { colors: themeColors, isDark } = useAppTheme();
  const uncompletedShoppingCount = shoppingItems.filter((i) => !i.checked).length;

  const realName =
    authUser?.user_metadata?.full_name ||
    authUser?.user_metadata?.name ||
    authUser?.email?.split('@')[0] ||
    mockUser.displayName;

  const realEmail = authUser?.email || 'chef@example.com';

  const NAV_ITEMS: NavItem[] = [
    {
      name: 'Home',
      path: '/(tabs)',
      iconActive: 'home',
      iconInactive: 'home-outline',
    },
    {
      name: 'Recipes',
      path: '/(tabs)/recipes',
      iconActive: 'book',
      iconInactive: 'book-outline',
    },
    {
      name: 'Planner',
      path: '/(tabs)/planner',
      iconActive: 'calendar',
      iconInactive: 'calendar-outline',
    },
    {
      name: 'Shopping',
      path: '/(tabs)/shopping',
      iconActive: 'cart',
      iconInactive: 'cart-outline',
      badge: uncompletedShoppingCount > 0 ? uncompletedShoppingCount : undefined,
    },
    {
      name: 'Profile',
      path: '/(tabs)/profile',
      iconActive: 'person',
      iconInactive: 'person-outline',
    },
  ];

  const isActive = (itemPath: string) => {
    if (itemPath === '/(tabs)') {
      return currentPath === '/' || currentPath === '/(tabs)' || currentPath === '/(tabs)/';
    }
    return currentPath.includes(itemPath);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.surface, borderRightColor: themeColors.border }]}>
      {/* Brand Header */}
      <View style={styles.brandHeader}>
        <View style={[styles.logoBadge, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
          <Text style={styles.logoEmoji}>🍳</Text>
        </View>
        <View style={styles.brandTextContainer}>
          <Text style={[styles.brandTitle, { color: themeColors.text }]}>Recipe Planner</Text>
          <Text style={[styles.brandSubtitle, { color: themeColors.muted }]}>Healthy &amp; Delicious</Text>
        </View>
      </View>

      {/* Nav List */}
      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <Pressable
              key={item.path}
              onPress={() => onNavigate(item.path)}
              style={({ pressed }) => [
                styles.navItem,
                active
                  ? [styles.navItemActive, { backgroundColor: themeColors.surfaceVariant, borderLeftColor: themeColors.primary }]
                  : styles.navItemInactive,
                pressed && styles.navItemPressed,
                Platform.OS === 'web' && ({ cursor: 'pointer', transition: 'all 0.15s ease' } as any),
              ]}
            >
              <Ionicons
                name={active ? item.iconActive : item.iconInactive}
                size={22}
                color={active ? themeColors.primary : themeColors.muted}
                style={styles.navIcon}
              />
              <Text
                style={[
                  styles.navLabel,
                  active ? [styles.navLabelActive, { color: themeColors.primary }] : [styles.navLabelInactive, { color: themeColors.muted }],
                ]}
              >
                {item.name}
              </Text>
              {typeof item.badge === 'number' && (
                <View style={[styles.badge, active ? styles.badgeActive : styles.badgeInactive]}>
                  <Text
                    style={[
                      styles.badgeText,
                      active ? styles.badgeTextActive : styles.badgeTextInactive,
                    ]}
                  >
                    {item.badge}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* User Footer Profile Card */}
      <View style={styles.footerContainer}>
        <View style={[styles.userCard, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
          <Image source={{ uri: mockUser.avatarUrl }} style={styles.avatar} />
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: themeColors.text }]} numberOfLines={1}>
              {realName}
            </Text>
            <Text style={[styles.userDietary, { color: themeColors.muted }]} numberOfLines={1}>
              ✉️ {realEmail}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 260,
    height: '100%',
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    justifyContent: 'space-between',
    ...shadows.subtle,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xl,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: {
    fontSize: 24,
  },
  brandTextContainer: {
    flex: 1,
  },
  brandTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    letterSpacing: -0.2,
  },
  brandSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  navList: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 3,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
  },
  navItemActive: {
    backgroundColor: '#FFF0E6', // Warm light tomato tint
  },
  navItemInactive: {
    backgroundColor: 'transparent',
  },
  navItemPressed: {
    backgroundColor: colors.surfaceVariant,
  },
  navIcon: {
    marginRight: spacing.sm + 2,
  },
  navLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  navLabelActive: {
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  navLabelInactive: {
    color: colors.textSecondary,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  badgeActive: {
    backgroundColor: colors.primary,
  },
  badgeInactive: {
    backgroundColor: colors.surfaceVariant,
  },
  badgeText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
  },
  badgeTextActive: {
    color: colors.white,
  },
  badgeTextInactive: {
    color: colors.muted,
  },
  footerContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs,
    gap: spacing.sm,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  userDietary: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 1,
  },
});

export default Sidebar;
