import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/auth';

export default function Index() {
  const { session, isLoading, isInitialized } = useAuthStore();

  if (isLoading && !isInitialized) {
    return null;
  }

  return <Redirect href={(session ? '/(tabs)' : '/(auth)/login') as any} />;
}
