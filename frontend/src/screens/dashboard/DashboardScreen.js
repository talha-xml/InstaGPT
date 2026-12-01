import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import styles from './DashboardScreen.styles';
import {
  checkBackend,
  getInstagramAccounts,
  getCurrentUser,
  getAgentStatus,
  startAgent,
  pauseAgent
} from '../../services/api';
import { getToken } from '../../services/authStorage';

export default function DashboardScreen({ navigation: navigationProp }) {
  const navigationHook = useNavigation();
  const navigation = navigationProp || navigationHook;

  const [menuVisible, setMenuVisible] = useState(false);
  const [userName, setUserName] = useState('');
  const [backendStatus, setBackendStatus] = useState('Checking...');

  const [instagramAccounts, setInstagramAccounts] = useState([]);
  const [instagramLoading, setInstagramLoading] = useState(true);
  const [agentStatus, setAgentStatus] = useState('stopped');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentStats, setAgentStats] = useState({
    publishedCount: 0,
    interactionsCount: 0,
    followersAnalyzedCount: 0
  });

  // Check backend connection when dashboard opens
  useEffect(() => {
    let isMounted = true;

    const testBackend = async () => {
      try {
        const data = await checkBackend();

        if (isMounted) {
          setBackendStatus(data.status === 'success' ? 'Connected' : 'Unexpected response');
        }
      } catch (error) {
        if (isMounted) {
          setBackendStatus('Disconnected');
        }
      }
    };

    testBackend();

    const avatarInitial = userName.trim() ? userName.trim().charAt(0).toUpperCase() : 'U';

    return () => {
      isMounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadInstagramAccounts = async () => {
        try {
          setInstagramLoading(true);

          const token = await getToken();

          if (!token) {
            throw new Error('Please log in again.');
          }

          const [data, agentData, userData] = await Promise.all([
            getInstagramAccounts(token),
            getAgentStatus(token).catch(() => null),
            getCurrentUser(token).catch(() => null)
          ]);

          if (isActive) {
            setInstagramAccounts(data.accounts || []);
            if (userData?.user?.name) {
              setUserName(userData.user.name);
            }
            if (agentData?.agent) {
              setAgentStatus(agentData.agent.status || 'stopped');
            }
            if (agentData?.stats) {
              setAgentStats(agentData.stats);
            }
          }
        } catch (error) {
          console.log('Instagram account loading error:', error.message);

          if (isActive) {
            setInstagramAccounts([]);
          }
        } finally {
          if (isActive) {
            setInstagramLoading(false);
          }
        }
      };

      loadInstagramAccounts();

      const avatarInitial = userName.trim() ? userName.trim().charAt(0).toUpperCase() : 'U';

      return () => {
        isActive = false;
      };
    }, [])
  );

  const connectedAccount = instagramAccounts.find(
    (account) => account.connectionStatus === 'connected'
  );

  const showComingSoon = (feature) => {
    Alert.alert(feature, 'This feature will be connected during the next development stages.');
  };

  const connectInstagram = () => {
    navigation.navigate('ConnectInstagram');
  };

  const handleToggleAgent = async () => {
    try {
      setAgentLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Please log in again.');
      }

      const result = agentStatus === 'active' ? await pauseAgent(token) : await startAgent(token);

      if (result?.agent?.status) {
        setAgentStatus(result.agent.status);
      }
    } catch (error) {
      Alert.alert('Agent Error', error.message);
    } finally {
      setAgentLoading(false);
    }
  };

  const managementItems = [
    {
      title: 'Create Post',
      description: 'Chat with AI to prepare and publish posts'
    },
    {
      title: 'Audience Analysis',
      description: 'Analyze available profiles'
    },
    {
      title: 'Contact Intelligence',
      description: 'Organize public contact details'
    },
    {
      title: 'Messages & Follow-ups',
      description: 'Manage personalized messages'
    },
    {
      title: 'Schedule & Preferences',
      description: 'Configure agent activity'
    },
    {
      title: 'Activity History',
      description: 'Review agent activities'
    }
  ];

  const avatarInitial = userName.trim() ? userName.trim().charAt(0).toUpperCase() : 'U';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>InstaGPT</Text>
            <Text style={styles.tagline}>Your Instagram AI Assistant</Text>
          </View>

          <View style={styles.profileContainer}>
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => setMenuVisible(!menuVisible)}
            >
              <Text style={styles.profileInitial}>{avatarInitial}</Text>
            </TouchableOpacity>

            {menuVisible && (
              <View style={styles.dropdownMenu}>
                {!!userName && (
                  <>
                    <View style={styles.dropdownUserHeader}>
                      <Text style={styles.dropdownUserName} numberOfLines={1}>
                        {userName}
                      </Text>
                    </View>
                    <View style={styles.dropdownDivider} />
                  </>
                )}

                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => {
                    setMenuVisible(false);
                    showComingSoon('Settings');
                  }}
                >
                  <Text style={styles.dropdownText}>Settings</Text>
                </TouchableOpacity>

                <View style={styles.dropdownDivider} />

                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => {
                    setMenuVisible(false);

                    if (navigation?.reset) {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }]
                      });
                    } else if (navigation?.replace) {
                      navigation.replace('Login');
                    } else if (navigation?.navigate) {
                      navigation.navigate('Login');
                    }
                  }}
                >
                  <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Welcome */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Dashboard</Text>
          <Text style={styles.welcomeSubtitle}>Welcome back! Here's your agent overview.</Text>
        </View>

        {/* Backend Connection */}
        <Text style={styles.cardDescription}>Backend Status: {backendStatus}</Text>

        {/* Instagram Connection */}
        <View style={styles.accountCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Instagram Account</Text>

            <View style={[styles.statusBadge, connectedAccount && styles.connectedBadge]}>
              <Text style={[styles.statusText, connectedAccount && styles.connectedText]}>
                {instagramLoading
                  ? 'Checking...'
                  : connectedAccount
                  ? 'Connected'
                  : 'Not Connected'}
              </Text>
            </View>
          </View>

          <Text style={styles.cardDescription}>
            {instagramLoading
              ? 'Checking your Instagram account connection...'
              : connectedAccount
              ? `@${connectedAccount.username} is connected to InstaGPT.`
              : 'Connect your Instagram Professional account to get started.'}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={connectInstagram}
            disabled={instagramLoading}
          >
            <Text style={styles.primaryButtonText}>
              {connectedAccount ? 'Manage Instagram' : 'Connect Instagram'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Agent Status */}
        <View style={styles.agentCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>AI Agent Status</Text>

            <View style={[styles.pausedBadge, agentStatus === 'active' && styles.connectedBadge]}>
              <Text style={[styles.pausedText, agentStatus === 'active' && styles.connectedText]}>
                {agentStatus === 'active'
                  ? 'Active'
                  : agentStatus === 'paused'
                  ? 'Paused'
                  : 'Stopped'}
              </Text>
            </View>
          </View>

          <Text style={styles.cardDescription}>
            {!connectedAccount
              ? 'Your agent is currently inactive. Connect Instagram before activating it.'
              : agentStatus === 'active'
              ? 'Your agent is active and managing scheduled posts & human-like interactions.'
              : 'Your Instagram account is connected. Activate the agent to start.'}
          </Text>

          <TouchableOpacity
            style={connectedAccount ? styles.primaryButton : styles.disabledButton}
            onPress={handleToggleAgent}
            disabled={!connectedAccount || agentLoading}
          >
            <Text style={connectedAccount ? styles.primaryButtonText : styles.disabledButtonText}>
              {agentLoading
                ? 'Updating...'
                : agentStatus === 'active'
                ? 'Pause Agent'
                : agentStatus === 'paused'
                ? 'Resume Agent'
                : 'Activate Agent'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Overview */}
        <Text style={styles.sectionTitle}>Overview</Text>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, styles.purpleText]}>{agentStats.publishedCount}</Text>
            <Text style={styles.statLabel}>Published</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, styles.pinkText]}>0</Text>
            <Text style={styles.statLabel}>Analyzed</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, styles.orangeText]}>0</Text>
            <Text style={styles.statLabel}>Drafts</Text>
          </View>
        </View>

        {/* Management */}
        <Text style={styles.sectionTitle}>Management</Text>

        <View style={styles.managementContainer}>
          {managementItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.managementCard}
              onPress={() => {
                if (item.title === 'Create Post') {
                  navigation.navigate('CreatePost');
                } else {
                  showComingSoon(item.title);
                }
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.managementTitle}>{item.title}</Text>
              <Text style={styles.managementDescription}>{item.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>InstaGPT · AI-powered Instagram management</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
