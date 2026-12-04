import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './src/screens/auth/login/LoginScreen';
import RegisterScreen from './src/screens/auth/register/RegisterScreen';
import DashboardScreen from './src/screens/dashboard/DashboardScreen';
import ConnectInstagramScreen from './src/screens/instagram/ConnectInstagramScreen';

import { getCurrentUser } from './src/services/api';
import { getToken, removeToken } from './src/services/authStorage';

import CreatePostScreen from './src/screens/publishing/CreatePostScreen';
import SettingsScreen from './src/screens/settings/SettingsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const token = await getToken();

        if (!token) {
          setInitialRoute('Login');
          return;
        }

        await getCurrentUser(token);

        setInitialRoute('Dashboard');
      } catch (error) {
        await removeToken();
        setInitialRoute('Login');
      }
    };

    checkAuthentication();
  }, []);

  // Wait until authentication check finishes
  if (!initialRoute) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Loading InstaGPT...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="CreatePost" component={CreatePostScreen} />
        <Stack.Screen name="ConnectInstagram" component={ConnectInstagramScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF'
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#666666'
  }
});
