import React from 'react';
import { View, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Sidebar } from '@/components/Sidebar';
import { colors, typography, shadows } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 800;
  const pathname = usePathname();
  const router = useRouter();
  const { colors: themeColors, isDark } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {isDesktop && (
        <Sidebar
          currentPath={pathname}
          onNavigate={(path) => router.push(path as any)}
        />
      )}
      <View style={styles.mainContent}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: themeColors.primary,
            tabBarInactiveTintColor: themeColors.muted,
            tabBarStyle: isDesktop
              ? { display: 'none' }
              : [
                  styles.bottomTabBar,
                  {
                    backgroundColor: themeColors.surface,
                    borderTopColor: themeColors.border,
                  },
                ],
            tabBarLabelStyle: styles.tabBarLabel,
            tabBarItemStyle: styles.tabBarItem,
            sceneStyle: { backgroundColor: themeColors.background },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarIcon: ({ focused }) => (
                <Ionicons
                  name={focused ? 'home' : 'home-outline'}
                  size={24}
                  color={focused ? themeColors.primary : themeColors.muted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="recipes"
            options={{
              title: 'Recipes',
              tabBarIcon: ({ focused }) => (
                <Ionicons
                  name={focused ? 'book' : 'book-outline'}
                  size={24}
                  color={focused ? themeColors.primary : themeColors.muted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="planner"
            options={{
              title: 'Planner',
              tabBarIcon: ({ focused }) => (
                <Ionicons
                  name={focused ? 'calendar' : 'calendar-outline'}
                  size={24}
                  color={focused ? themeColors.primary : themeColors.muted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="shopping"
            options={{
              title: 'Shopping',
              tabBarIcon: ({ focused }) => (
                <Ionicons
                  name={focused ? 'cart' : 'cart-outline'}
                  size={24}
                  color={focused ? themeColors.primary : themeColors.muted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ focused }) => (
                <Ionicons
                  name={focused ? 'person' : 'person-outline'}
                  size={24}
                  color={focused ? themeColors.primary : themeColors.muted}
                />
              ),
            }}
          />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
    backgroundColor: colors.background,
  },
  mainContent: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
  },
  bottomTabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 88 : 64,
    paddingBottom: Platform.OS === 'ios' ? 28 : 10,
    paddingTop: 8,
    ...shadows.subtle,
  },
  tabBarLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  tabBarItem: {
    paddingVertical: 2,
  },
});
