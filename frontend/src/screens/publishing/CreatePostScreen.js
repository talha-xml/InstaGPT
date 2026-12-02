import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import styles from './CreatePostScreen.styles';
import { getToken } from '../../services/authStorage';
import {
  getInstagramAccounts,
  generateCaption,
  uploadMedia,
  createInstagramMediaContainer,
  publishInstagramMedia
} from '../../services/api';

export default function CreatePostScreen({ navigation }) {
  const [media, setMedia] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [reviewData, setReviewData] = useState(null);
  const [connectedAccount, setConnectedAccount] = useState(null);

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: false,
      quality: 1
    });

    if (!result.canceled) {
      setMedia(result.assets[0]);
      setReviewData(null);
    }
  };

  const handlePreparePost = async () => {
    if (!media) {
      Alert.alert('Media required', 'Please select an image or video first.');
      return;
    }

    try {
      setLoading(true);
      setStatusText('Preparing post & checking Instagram connection...');

      const token = await getToken();
      if (!token) {
        throw new Error('Please log in again.');
      }

      const accountsRes = await getInstagramAccounts(token);
      const connected = (accountsRes.accounts || []).find(
        (a) => a.connectionStatus === 'connected'
      );
      setConnectedAccount(connected || null);

      let finalCaption = message.trim();
      if (!finalCaption) {
        setStatusText('Generating caption & hashtags with AI...');
        const generated = await generateCaption(
          token,
          'Engaging Instagram post for my audience'
        );
        finalCaption = generated.hashtags
          ? `${generated.caption}\n\n${generated.hashtags}`
          : generated.caption;
      }

      setReviewData({
        caption: finalCaption
      });
    } catch (error) {
      Alert.alert('Preparation Error', error.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handlePublish = async () => {
    if (!connectedAccount) {
      Alert.alert(
        'Instagram Not Connected',
        'Please connect your Instagram Professional account before posting.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect', onPress: () => navigation.navigate('ConnectInstagram') }
        ]
      );
      return;
    }

    if (!reviewData?.caption?.trim()) {
      Alert.alert('Caption Required', 'Please enter a caption before posting.');
      return;
    }

    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Please log in again.');
      }

      setStatusText('Uploading media to cloud...');
      const uploadRes = await uploadMedia(token, media);
      if (!uploadRes?.mediaUrl) {
        throw new Error('Media upload succeeded but no media URL was returned.');
      }

      setStatusText('Creating Instagram media container...');
      const containerRes = await createInstagramMediaContainer(
        token,
        connectedAccount.id,
        uploadRes.mediaUrl,
        reviewData.caption.trim()
      );
      if (!containerRes?.containerId) {
        throw new Error('Instagram container was not created.');
      }

      setStatusText('Publishing to Instagram...');
      await publishInstagramMedia(token, connectedAccount.id, containerRes.containerId);

      Alert.alert('Published!', 'Your post has been published to Instagram.', [
        {
          text: 'OK',
          onPress: () => {
            setMedia(null);
            setMessage('');
            setReviewData(null);
            navigation.goBack();
          }
        }
      ]);
    } catch (error) {
      Alert.alert('Publish Error', error.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={loading}>
          <Text style={styles.backButton}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Create Post</Text>
        <Text style={styles.subtitle}>Your AI publishing assistant</Text>
      </View>

      <View style={styles.chatArea}>
        <View style={styles.agentMessage}>
          <Text style={styles.agentLabel}>InstaGPT</Text>
          <Text style={styles.messageText}>
            Select a photo or video and enter a caption (or leave it blank and I will generate one
            for you). You will verify all details before posting.
          </Text>
        </View>

        {media && (
          <View style={styles.mediaContainer}>
            {media.type === 'video' ? (
              <Text style={styles.mediaName}>
                Video selected: {media.fileName || 'Selected video'}
              </Text>
            ) : (
              <Image source={{ uri: media.uri }} style={styles.preview} />
            )}

            {!reviewData && (
              <TouchableOpacity onPress={() => setMedia(null)} disabled={loading}>
                <Text style={styles.removeMedia}>Remove media</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {reviewData && (
          <View style={styles.agentMessage}>
            <Text style={styles.agentLabel}>Verify Post Details</Text>
            <Text style={styles.messageText}>
              Account:{' '}
              {connectedAccount
                ? `@${connectedAccount.username || connectedAccount.instagramUserId}`
                : 'Not connected'}
            </Text>
            <Text style={[styles.agentLabel, { marginTop: 10 }]}>Final Caption</Text>
            <TextInput
              style={[styles.input, { marginTop: 6 }]}
              value={reviewData.caption}
              onChangeText={(text) => setReviewData({ ...reviewData, caption: text })}
              multiline
              editable={!loading}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.mediaButton, { flex: 1, marginBottom: 0 }]}
                onPress={() => setReviewData(null)}
                disabled={loading}
              >
                <Text style={styles.mediaButtonText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sendButton, { flex: 1 }]}
                onPress={handlePublish}
                disabled={loading}
              >
                <Text style={styles.sendButtonText}>Post to Instagram</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {loading && (
          <View style={{ alignItems: 'center', marginVertical: 15 }}>
            <ActivityIndicator size="large" color="#833AB4" />
            {!!statusText && <Text style={[styles.messageText, { marginTop: 8 }]}>{statusText}</Text>}
          </View>
        )}
      </View>

      {!reviewData && (
        <View style={styles.inputArea}>
          <TouchableOpacity style={styles.mediaButton} onPress={pickMedia} disabled={loading}>
            <Text style={styles.mediaButtonText}>+ Add Photo / Video</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="Enter caption (optional — leave blank for AI)..."
            placeholderTextColor="#888"
            value={message}
            onChangeText={setMessage}
            multiline
            editable={!loading}
          />

          <TouchableOpacity style={styles.sendButton} onPress={handlePreparePost} disabled={loading}>
            <Text style={styles.sendButtonText}>Review & Verify</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}
