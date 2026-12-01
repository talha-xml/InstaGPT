import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { startInstagramOAuth, getInstagramAccounts, disconnectInstagram } from '../../services/api';
import { getToken } from '../../services/authStorage';
import styles from './ConnectInstagramScreen.styles';

WebBrowser.maybeCompleteAuthSession();

export default function ConnectInstagramScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState([]);

  const connectedAccounts = accounts.filter((a) => a.connectionStatus === 'connected');
  const isConnected = connectedAccounts.length > 0;

  const loadAccounts = async () => {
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
  };

  useEffect(() => {
    loadAccounts();
  }, []);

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

      const redirectUrl = require('expo-linking').createURL('instagram-connected');
      const authResult = await WebBrowser.openAuthSessionAsync(result.loginUrl, redirectUrl);

      if (authResult.type === 'success') {
        await loadAccounts();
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
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reconnect', onPress: handleConnectInstagram }
        ]
      );
      return;
    }

    handleConnectInstagram();
  };

  const handleDisconnectPress = () => {
    Alert.alert(
      'Disconnect Instagram',
      'This will revoke your Instagram connection and stop all agent operations. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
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
    <View style={styles.container}>
      <Text style={styles.title}>{isConnected ? 'Instagram Connected' : 'Connect Instagram'}</Text>

      <Text style={styles.status}>Connected Accounts: {connectedAccounts.length}</Text>

      {connectedAccounts.map((account) => (
        <View key={account.id}>
          <Text style={styles.status}>@{account.username || account.instagramUserId}</Text>

          <Text style={styles.status}>Status: {account.connectionStatus}</Text>
        </View>
      ))}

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
        style={isConnected ? styles.closeButton : styles.button}
        onPress={handleConnectPress}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {isConnected ? 'Reconnect Instagram' : 'Connect Instagram'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.closeButton} onPress={loadAccounts} disabled={loading}>
        <Text style={styles.buttonText}>Refresh Connection</Text>
      </TouchableOpacity>

      {isConnected && (
        <TouchableOpacity style={styles.closeButton} onPress={handleDisconnectPress} disabled={loading}>
          <Text style={styles.buttonText}>Disconnect Instagram</Text>
        </TouchableOpacity>
      )}

      {loading && <ActivityIndicator size="large" />}
    </View>
  );
}
