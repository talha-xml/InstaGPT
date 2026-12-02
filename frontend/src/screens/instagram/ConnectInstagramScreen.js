import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';

import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';

import { startInstagramOAuth, getInstagramAccounts, disconnectInstagram } from '../../services/api';

import { getToken } from '../../services/authStorage';
import styles from './ConnectInstagramScreen.styles';

WebBrowser.maybeCompleteAuthSession();

export default function ConnectInstagramScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState([]);

  const connectedAccounts = accounts.filter((account) => account.connectionStatus === 'connected');

  const isConnected = connectedAccounts.length > 0;
  const connectedAccount = connectedAccounts[0];

  const loadAccounts = useCallback(async () => {
    try {
      const token = await getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const result = await getInstagramAccounts(token);
      setAccounts(result.accounts || []);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleConnectInstagram = async () => {
    try {
      setLoading(true);

      const token = await getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const result = await startInstagramOAuth(token);

      if (!result.loginUrl) {
        throw new Error('Instagram login URL was not received.');
      }

      const redirectUrl = Linking.createURL('instagram-connected');

      const authResult = await WebBrowser.openAuthSessionAsync(result.loginUrl, redirectUrl);

      if (authResult.type === 'success') {
        const returnedUrl = authResult.url ? new URL(authResult.url) : null;

        const status = returnedUrl?.searchParams?.get('status');
        const errorMessage = returnedUrl?.searchParams?.get('message');

        if (status === 'error') {
          Alert.alert(
            'Connection Error',
            errorMessage || 'Instagram authentication could not be completed.'
          );
        } else {
          await loadAccounts();

          Alert.alert('Connection Complete', 'Your Instagram connection has been refreshed.');
        }
      } else if (authResult.type === 'cancel') {
        console.log('Instagram connection was cancelled.');
      }
    } catch (error) {
      Alert.alert('Connection Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectPress = () => {
    if (isConnected) {
      Alert.alert(
        'Already Connected',
        'Your Instagram account is already connected. Do you want to reconnect?',
        [
          {
            text: 'Cancel',
            style: 'cancel'
          },
          {
            text: 'Reconnect',
            onPress: handleConnectInstagram
          }
        ]
      );

      return;
    }

    handleConnectInstagram();
  };

  const handleDisconnectPress = () => {
    Alert.alert(
      'Disconnect Instagram',
      'This will disconnect your Instagram account and stop agent operations. Continue?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);

              const token = await getToken();

              if (!token) {
                throw new Error('Please log in again.');
              }

              await disconnectInstagram(token);
              await loadAccounts();

              Alert.alert('Disconnected', 'Your Instagram account has been disconnected.');
            } catch (error) {
              Alert.alert('Disconnect Error', error.message);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="logo-instagram" size={38} color="#753BB1" />
        </View>

        <Text style={styles.title}>{isConnected ? 'Instagram Account' : 'Connect Instagram'}</Text>

        <Text style={styles.subtitle}>
          Connect your Instagram Professional account to unlock your AI-powered Instagram assistant.
        </Text>
      </View>

      {/* Connected Account */}
      <View style={styles.accountSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Account</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{isConnected ? '1 Connected' : 'Not Connected'}</Text>
          </View>
        </View>

        {isConnected ? (
          <View style={styles.accountCard}>
            <View style={styles.accountIcon}>
              <Ionicons name="logo-instagram" size={23} color="#753BB1" />
            </View>

            <View style={styles.accountInfo}>
              <Text style={styles.accountUsername} numberOfLines={1} ellipsizeMode="tail">
                @{connectedAccount.username || connectedAccount.instagramUserId}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="logo-instagram" size={32} color="#753BB1" />

            <Text style={styles.emptyTitle}>No account connected</Text>

            <Text style={styles.emptyDescription}>
              Connect your Instagram Professional account to get started.
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.buttonContainer}>
        {isConnected && (
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate('Dashboard')}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Go to Dashboard</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.disabledButton]}
          onPress={handleConnectPress}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {isConnected ? 'Reconnect Instagram' : 'Connect Instagram'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={loadAccounts} disabled={loading}>
          <Text style={styles.secondaryButtonText}>Refresh Connection</Text>
        </TouchableOpacity>

        {isConnected && (
          <TouchableOpacity
            style={styles.dangerButton}
            onPress={handleDisconnectPress}
            disabled={loading}
          >
            <Text style={styles.dangerButtonText}>Disconnect Instagram</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading && <ActivityIndicator size="large" color="#753BB1" style={styles.loader} />}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Secure connection powered by Meta</Text>
      </View>
    </ScrollView>
  );
}
