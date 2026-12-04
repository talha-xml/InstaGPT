import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView
} from 'react-native';
import styles from './SettingsScreen.styles';
import { deleteAccount } from '../../services/api';
import { getToken, removeToken } from '../../services/authStorage';

export default function SettingsScreen({ navigation }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDeletePress = () => {
    if (!password) {
      Alert.alert('Password Required', 'Please enter your InstaGPT password to confirm.');
      return;
    }

    Alert.alert(
      'Delete InstaGPT Account',
      'This will permanently delete your InstaGPT account, settings, and Instagram connection records. Your actual Instagram account and Meta Business Portfolio will NOT be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const token = await getToken();
              if (!token) {
                throw new Error('Please log in again.');
              }

              await deleteAccount(token, password);
              await removeToken();

              Alert.alert('Account Deleted', 'Your InstaGPT account has been deleted.', [
                {
                  text: 'OK',
                  onPress: () =>
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'Login' }]
                    })
                }
              ]);
            } catch (error) {
              Alert.alert('Delete Failed', error.message);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={loading}>
          <Text style={styles.backButton}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Settings</Text>

        <View style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>Delete Account</Text>
          <Text style={styles.dangerDescription}>
            Deleting your InstaGPT account removes all your InstaGPT data and Instagram
            connections so you can link your Instagram to a different InstaGPT account. Your
            original Instagram account and Meta Business Portfolio will not be touched.
          </Text>

          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your InstaGPT password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!loading}
          />

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDeletePress}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.deleteButtonText}>Delete Account</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

