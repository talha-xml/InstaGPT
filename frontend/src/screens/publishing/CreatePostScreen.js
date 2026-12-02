import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  Pressable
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
import { Ionicons } from '@expo/vector-icons';

const MAX_CAROUSEL_ITEMS = 10;

export default function CreatePostScreen({ navigation }) {
  const [mediaList, setMediaList] = useState([]);
  const [postType, setPostType] = useState('POST'); // 'POST' | 'REEL'
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [reviewData, setReviewData] = useState(null);
  const [connectedAccount, setConnectedAccount] = useState(null);

  const pickPostMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_CAROUSEL_ITEMS,
      quality: 1
    });

    if (!result.canceled && result.assets?.length) {
      setPostType('POST');
      setMediaList(result.assets.slice(0, MAX_CAROUSEL_ITEMS));
      setReviewData(null);
    }
  };

  const pickReelMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsMultipleSelection: false,
      quality: 1
    });

    if (!result.canceled && result.assets?.length) {
      setPostType('REEL');
      setMediaList([result.assets[0]]);
      setReviewData(null);
    }
  };

  const removeMediaItem = (index) => {
    const updated = mediaList.filter((_, i) => i !== index);
    setMediaList(updated);
    if (updated.length === 0) {
      setReviewData(null);
    }
  };

  const handlePreparePost = async () => {
    if (mediaList.length === 0) {
      Alert.alert('Media required', 'Please select Posts (photo/video) or a Reel first.');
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
          postType === 'REEL'
            ? 'Engaging Instagram Reel for my audience'
            : 'Engaging Instagram post for my audience'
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

      const uploadedItems = [];
      for (let i = 0; i < mediaList.length; i++) {
        setStatusText(`Uploading media ${i + 1} of ${mediaList.length} to cloud...`);
        const uploadRes = await uploadMedia(token, mediaList[i]);
        if (!uploadRes?.mediaUrl) {
          throw new Error('Media upload succeeded but no media URL was returned.');
        }
        uploadedItems.push({
          mediaUrl: uploadRes.mediaUrl,
          mediaType: uploadRes.mediaType || (mediaList[i].type === 'video' ? 'video' : 'image'),
          publicId: uploadRes.publicId
        });
      }

      setStatusText('Creating Instagram media container...');
      const isCarousel = postType === 'POST' && uploadedItems.length > 1;
      const containerPayload = isCarousel
        ? {
            postType: 'CAROUSEL',
            items: uploadedItems,
            caption: reviewData.caption.trim()
          }
        : {
            mediaUrl: uploadedItems[0].mediaUrl,
            mediaType: uploadedItems[0].mediaType,
            postType,
            caption: reviewData.caption.trim()
          };

      const containerRes = await createInstagramMediaContainer(
        token,
        connectedAccount.id,
        containerPayload
      );
      if (!containerRes?.containerId) {
        throw new Error('Instagram container was not created.');
      }

      setStatusText(
        postType === 'REEL' || uploadedItems.some((item) => item.mediaType === 'video')
          ? 'Processing & publishing to Instagram (videos may take a moment)...'
          : 'Publishing to Instagram...'
      );

      await publishInstagramMedia(token, connectedAccount.id, containerRes.containerId, {
        postType: isCarousel ? 'CAROUSEL' : postType,
        mediaType: uploadedItems[0].mediaType,
        publicIds: uploadedItems.map((item) => ({
          publicId: item.publicId,
          mediaType: item.mediaType
        }))
      });

      Alert.alert(
        'Published!',
        `Your ${
          postType === 'REEL' ? 'Reel' : isCarousel ? 'Carousel post' : 'post'
        } has been published to Instagram.`,
        [
          {
            text: 'OK',
            onPress: () => {
              setMediaList([]);
              setMessage('');
              setReviewData(null);
              navigation.goBack();
            }
          }
        ]
      );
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
            Choose <Text style={{ fontWeight: 'bold' }}>Posts</Text> or{' '}
            <Text style={{ fontWeight: 'bold' }}>Reel.</Text> Leave caption blank if you want AI to
            generate then verify before posting.
          </Text>
        </View>

        {mediaList.length > 0 && (
          <View style={styles.mediaContainer}>
            <Text style={styles.agentLabel}>
              {postType === 'REEL'
                ? 'Selected Reel (1 video)'
                : `Selected Post (${mediaList.length}/${MAX_CAROUSEL_ITEMS} items)`}
            </Text>

            <View style={styles.mediaGrid}>
              {mediaList.map((item, index) => (
                <View key={`${item.uri}-${index}`} style={styles.mediaItem}>
                  {item.type === 'video' ? (
                    <View style={[styles.preview, styles.videoPreview]}>
                      <Ionicons name="videocam" size={30} color="#FFFFFF" />
                      <Text style={styles.videoLabel} numberOfLines={2}>
                        {item.fileName || 'Selected video'}
                      </Text>
                    </View>
                  ) : (
                    <Image source={{ uri: item.uri }} style={styles.preview} />
                  )}

                  {!reviewData && (
                    <TouchableOpacity
                      style={styles.removeMediaButton}
                      onPress={() => removeMediaItem(index)}
                      disabled={loading}
                    >
                      <Ionicons name="close" size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {loading && !reviewData && (
          <View style={{ alignItems: 'center', marginVertical: 15 }}>
            <ActivityIndicator size="large" color="#833AB4" />
            {!!statusText && (
              <Text style={[styles.messageText, { marginTop: 8 }]}>{statusText}</Text>
            )}
          </View>
        )}
      </View>

      <Modal
        visible={!!reviewData}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loading) setReviewData(null);
        }}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => {
            if (!loading) setReviewData(null);
          }}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>Verify Post Details</Text>

              <Text style={styles.modalMeta}>
                Type:{' '}
                <Text style={styles.modalMetaValue}>
                  {postType === 'REEL' ? 'Reel' : mediaList.length > 1 ? 'Carousel Post' : 'Post'}
                </Text>
              </Text>

              <Text style={styles.modalMeta}>
                Account:{' '}
                <Text style={styles.modalMetaValue}>
                  {connectedAccount
                    ? `@${connectedAccount.username || connectedAccount.instagramUserId}`
                    : 'Not connected'}
                </Text>
              </Text>

              <Text style={styles.modalMeta}>
                Media:{' '}
                <Text style={styles.modalMetaValue}>
                  {mediaList.length} {mediaList.length === 1 ? 'item' : 'items'}
                </Text>
              </Text>

              <Text style={styles.modalLabel}>Final Caption</Text>
              <TextInput
                style={styles.modalInput}
                value={reviewData?.caption || ''}
                onChangeText={(text) => setReviewData({ ...reviewData, caption: text })}
                multiline
                editable={!loading}
              />

              {loading && (
                <View style={styles.modalLoadingBox}>
                  <ActivityIndicator size="small" color="#833AB4" />
                  {!!statusText && <Text style={styles.modalLoadingText}>{statusText}</Text>}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalEditButton}
                onPress={() => setReviewData(null)}
                disabled={loading}
              >
                <Text style={styles.modalEditButtonText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPostButton}
                onPress={handlePublish}
                disabled={loading}
              >
                <Text style={styles.modalPostButtonText}>{loading ? 'Posting...' : 'Post'}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {!reviewData && (
        <View style={styles.inputArea}>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            <TouchableOpacity
              style={[styles.mediaButton, { flex: 1, marginBottom: 0 }]}
              onPress={pickPostMedia}
              disabled={loading}
            >
              <Text style={styles.mediaButtonText}>Posts</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.mediaButton, { flex: 1, marginBottom: 0 }]}
              onPress={pickReelMedia}
              disabled={loading}
            >
              <Text style={styles.mediaButtonText}>Reel</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Enter caption (optional — leave blank for AI)..."
            placeholderTextColor="#888"
            value={message}
            onChangeText={setMessage}
            multiline
            editable={!loading}
          />

          <TouchableOpacity
            style={styles.sendButton}
            onPress={handlePreparePost}
            disabled={loading}
          >
            <Text style={styles.sendButtonText}>Review & Verify</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}
