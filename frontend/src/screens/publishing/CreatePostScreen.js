import React, { useRef, useState } from 'react';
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
  Pressable,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

import styles, { markdownStyles } from './CreatePostScreen.styles';
import { getToken } from '../../services/authStorage';

import {
  getInstagramAccounts,
  chatWithAgent,
  createAgentPostDraft,
  approveAgentPostDraft,
  uploadMedia,
  schedulePost,
  parseScheduleDateTime
} from '../../services/api';
import Markdown from 'react-native-markdown-display';

const MAX_CAROUSEL_ITEMS = 10;

export default function CreatePostScreen({ navigation }) {
  const [mediaList, setMediaList] = useState([]);
  const [postType, setPostType] = useState('POST');
  const [chatInput, setChatInput] = useState('');
  const [caption, setCaption] = useState('');
  const [attachmentMenuVisible, setAttachmentMenuVisible] = useState(false);

  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      text: 'InstaGPT is ready to help you create Instagram posts and Reels. You can attach media and ask for captions, hashtags, or any creative suggestions. Type your message below to get started!'
    }
  ]);

  const [chatLoading, setChatLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [reviewData, setReviewData] = useState(null);
  const [connectedAccount, setConnectedAccount] = useState(null);
  const [lastAttached, setLastAttached] = useState({ media: [], postType: 'POST' });
  const [awaitingScheduleTime, setAwaitingScheduleTime] = useState(false);
  const [pendingPost, setPendingPost] = useState(null);

  // AI-generated caption selection
  const [captionOptions, setCaptionOptions] = useState([]);
  const [selectedCaption, setSelectedCaption] = useState('');
  const [awaitingPublishConfirmation, setAwaitingPublishConfirmation] = useState(false);

  const publishInProgress = useRef(false);

  // Select images/videos for a normal post or carousel
  const pickPostMedia = async () => {
    setAttachmentMenuVisible(false);

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_CAROUSEL_ITEMS,
      quality: 0.6,
      base64: true
    });

    if (!result.canceled && result.assets?.length) {
      setPostType('POST');
      setMediaList(result.assets.slice(0, MAX_CAROUSEL_ITEMS));
      setReviewData(null);
      setPendingPost(null);
      setCaptionOptions([]);
      setSelectedCaption('');
      setAwaitingPublishConfirmation(false);
    }
  };

  // Select one video for a Reel
  const pickReelMedia = async () => {
    setAttachmentMenuVisible(false);

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsMultipleSelection: false,
      quality: 1
    });

    if (!result.canceled && result.assets?.length) {
      setPostType('REEL');
      setMediaList([result.assets[0]]);
      setReviewData(null);
      setPendingPost(null);
      setCaptionOptions([]);
      setSelectedCaption('');
      setAwaitingPublishConfirmation(false);
    }
  };

  // Remove a selected media item
  const removeMediaItem = (index) => {
    const updated = mediaList.filter((_, i) => i !== index);

    setMediaList(updated);

    if (updated.length === 0) {
      setReviewData(null);
    }
  };

  // Send chat message to InstaGPT and handle response
  const handleSendChat = async () => {
    const trimmed = chatInput.trim();
    const attachedMedia = [...mediaList];
    const attachedPostType = postType;

    if (!trimmed && attachedMedia.length > 0) {
      Alert.alert(
        'Message Required',
        'Please enter a message to send your selected media to InstaGPT.'
      );
      return;
    }

    if (!trimmed || chatLoading) return;

    const activeMedia = pendingPost?.media?.length
      ? pendingPost.media
      : attachedMedia.length > 0
      ? attachedMedia
      : lastAttached.media;

    const activePostType =
      pendingPost?.postType ||
      (attachedMedia.length > 0 ? attachedPostType : lastAttached.postType);

    const updatedHistory = [
      ...chatMessages,
      {
        role: 'user',
        text: trimmed,
        media: attachedMedia.length > 0 ? attachedMedia : null,
        postType: attachedMedia.length > 0 ? attachedPostType : null
      }
    ];

    setChatMessages(updatedHistory);
    setChatInput('');
    setMediaList([]);

    // Handle date/time input when user previously chose LATER
    if (awaitingScheduleTime && activeMedia.length > 0) {
      try {
        setChatLoading(true);
        const token = await getToken();
        if (!token) throw new Error('Please log in again.');

        let parsedDate = new Date(trimmed);
        if (Number.isNaN(parsedDate.getTime())) {
          const parsedRes = await parseScheduleDateTime(token, trimmed);
          if (parsedRes?.iso) {
            parsedDate = new Date(parsedRes.iso);
          }
        }

        if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
          setChatMessages([
            ...updatedHistory,
            {
              role: 'assistant',
              text: 'Please enter a valid future date and time (e.g., "Dec 4, 2026 at 5pm" or "2026-12-05 18:30").'
            }
          ]);
          return;
        }

        const accountsRes = await getInstagramAccounts(token);
        const connected = (accountsRes.accounts || []).find(
          (a) => a.connectionStatus === 'connected'
        );
        if (!connected) {
          throw new Error('Connect an Instagram Professional account before scheduling.');
        }

        const uploadRes = await uploadMedia(token, activeMedia[0]);
        if (!uploadRes?.mediaUrl) {
          throw new Error('Media upload failed.');
        }

        await schedulePost(token, {
          accountId: connected.id,
          mediaUrl: uploadRes.mediaUrl,
          mediaType: activePostType === 'REEL' ? 'REEL' : uploadRes.mediaType || 'IMAGE',
          caption: caption.trim() || 'Scheduled via InstaGPT',
          scheduledFor: parsedDate.toISOString()
        });

        setAwaitingScheduleTime(false);
        setMediaList([]);
        setLastAttached({ media: [], postType: 'POST' });
        setCaption('');

        setChatMessages([
          ...updatedHistory,
          {
            role: 'assistant',
            text: `Your post has been scheduled for ${parsedDate.toLocaleString()}! It will be published automatically when the time arrives.`
          }
        ]);
      } catch (error) {
        setChatMessages([
          ...updatedHistory,
          { role: 'assistant', text: `Scheduling failed: ${error.message}` }
        ]);
      } finally {
        setChatLoading(false);
      }
      return;
    }

    // If user types LATER, ask for date and time
    if (activeMedia.length > 0 && /^later$/i.test(trimmed)) {
      const lastAssistantMsg =
        [...chatMessages].reverse().find((m) => m.role === 'assistant')?.text || '';
      const cleaned = lastAssistantMsg
        .replace(/type\s+["']?yes["']?.*$/gi, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .trim();
      setCaption(caption.trim() || cleaned);
      setAwaitingScheduleTime(true);

      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: 'Sure! What date and time should I schedule this post for? (e.g., 2026-12-05 18:30)'
        }
      ]);
      return;
    }

    // Security check: only publish if user types strictly "YES", "yes", "NOW", or "now"
    if (activeMedia.length > 0 && /^(yes|now)$/i.test(trimmed)) {
      const stripMarkdown = (text) =>
        text
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .replace(/__(.*?)__/g, '$1')
          .replace(/`([^`]+)`/g, '$1')
          .replace(/^#+\s+/gm, '')
          .trim();

      const extractProposedCaption = (msg) => {
        if (!msg) return '';
        const tagMatch = msg.match(/\[CAPTION\]([\s\S]*?)\[\/CAPTION\]/i);
        if (tagMatch && tagMatch[1]) {
          return stripMarkdown(tagMatch[1])
            .replace(/^["']+|["']+$/g, '')
            .trim();
        }
        let cleaned = msg
          .replace(/type\s+["']?yes["']?\s+if\s+you\s+want\s+to\s+publish\.?/gi, '')
          .trim();

        const captionMatch = cleaned.match(
          /(?:here\s+is\s+your\s+proposed\s+caption|here'?s\s+option\s+\d+|proposed\s+caption|option\s+\d+|caption)\s*[:\-]\s*\n*([\s\S]+)/i
        );
        if (captionMatch && captionMatch[1]) {
          cleaned = captionMatch[1].trim();
        }

        cleaned = stripMarkdown(cleaned)
          .replace(/^["']+|["']+$/g, '')
          .trim();
        return cleaned;
      };

      const lastAssistantMsg =
        [...chatMessages].reverse().find((m) => m.role === 'assistant')?.text || '';
      const captionToUse =
        stripMarkdown(caption.trim()) || extractProposedCaption(lastAssistantMsg) || '';
      setCaption(captionToUse);

      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: 'Please review the details and tap "Post to Instagram" in the popup to publish.'
        }
      ]);

      try {
        setLoading(true);
        const token = await getToken();
        if (!token) throw new Error('Please log in again.');

        const accountsRes = await getInstagramAccounts(token);
        const connected = (accountsRes.accounts || []).find(
          (a) => a.connectionStatus === 'connected'
        );
        if (!connected) {
          throw new Error('Connect an Instagram Professional account before posting.');
        }

        setConnectedAccount(connected);
        setPendingPost({
          draftId: pendingPost?.draftId || null,
          media: activeMedia,
          postType: activePostType,
          account: connected
        });
        setReviewData({ source: 'agent' });
      } catch (error) {
        Alert.alert('Preparation Error', error.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Preserve newly attached media for subsequent option selection and confirmation.
    if (attachedMedia.length > 0) {
      setLastAttached({
        media: attachedMedia,
        postType: attachedPostType
      });
    }

    // Recognize selection such as "Go with option 3".
    const optionMatch = trimmed.match(/\boption\s*#?\s*(\d+)\b/i);

    if (optionMatch && captionOptions.length > 0) {
      const optionNumber = Number(optionMatch[1]);

      if (optionNumber < 1 || optionNumber > captionOptions.length) {
        setChatMessages([
          ...updatedHistory,
          {
            role: 'assistant',
            text: `Please select a valid option between 1 and ${captionOptions.length}.`
          }
        ]);
        return;
      }

      const chosenCaption = captionOptions[optionNumber - 1];

      setSelectedCaption(chosenCaption);
      setAwaitingPublishConfirmation(true);

      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: `You've selected **Option ${optionNumber}**.\n\n${chosenCaption}\n\nIf you're happy with this caption, type exactly **YES**. I'll then show you the final post review. Nothing will be published until you press the Post button.`
        }
      ]);

      return;
    }

    const isExactConfirmation = /^YES$/i.test(trimmed);

    const isAlternativeConfirmation =
      /^(YEP|YEAH|YUP|SURE|OK|OKAY|CONFIRM|GO AHEAD|DO IT|PUBLISH|POST IT)$/i.test(trimmed);

    // YES only opens the review popup. It never publishes directly.
    if (awaitingPublishConfirmation && isExactConfirmation) {
      if (!selectedCaption || activeMedia.length === 0) {
        setChatMessages([
          ...updatedHistory,
          {
            role: 'assistant',
            text: 'Your selected caption or media is missing. Please select a caption option again.'
          }
        ]);
        return;
      }

      setCaption(selectedCaption);

      setPendingPost({
        media: activeMedia,
        postType: activePostType,
        caption: selectedCaption
      });

      setReviewData({ source: 'agent' });
      setAwaitingPublishConfirmation(false);

      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: 'Your selected caption is ready for review. Check the popup and press Post when you are ready. Nothing has been published yet.'
        }
      ]);

      return;
    }

    // Alternative confirmations must never be treated as YES.
    if (awaitingPublishConfirmation && isAlternativeConfirmation) {
      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: 'Please type exactly **YES** to open the post review. Nothing has been published.'
        }
      ]);
      return;
    }

    // While waiting for confirmation, do not send unrelated messages to the LLM.
    if (awaitingPublishConfirmation) {
      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: 'Your caption is selected. Type exactly **YES** to review it, or tell me another option number to change your selection.'
        }
      ]);
      return;
    }

    try {
      setChatLoading(true);

      const token = await getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const images = attachedMedia
        .filter((m) => m.type !== 'video' && m.base64)
        .slice(0, 4)
        .map((m) => `data:${m.mimeType || 'image/jpeg'};base64,${m.base64}`);

      const videoAssets = attachedMedia.filter((m) => m.type === 'video').slice(0, 2);

      const videos = [];

      for (const v of videoAssets) {
        if (v.base64) {
          videos.push({
            mimeType: v.mimeType || 'video/mp4',
            data: v.base64
          });
        } else if (v.uri) {
          try {
            const resp = await fetch(v.uri);
            const blob = await resp.blob();

            const base64Data = await new Promise((resolve, reject) => {
              const reader = new FileReader();

              reader.onloadend = () => {
                const resStr = reader.result || '';
                resolve(resStr.split(',')[1] || '');
              };

              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });

            if (base64Data) {
              videos.push({
                mimeType: v.mimeType || 'video/mp4',
                data: base64Data
              });
            }
          } catch {
            // Skip unreadable video
          }
        }
      }

      const videoCount = attachedMedia.filter((m) => m.type === 'video').length;

      const imageCount = attachedMedia.length - videoCount;

      const mediaSummary =
        attachedMedia.length > 0
          ? `${
              attachedPostType === 'REEL' ? 'Reel' : 'Post'
            }: ${imageCount} image(s), ${videoCount} video(s)`
          : '';

      const res = await chatWithAgent(
        token,
        trimmed,
        chatMessages.map(({ role, text }) => ({ role, text })),
        images,
        mediaSummary,
        attachedPostType,
        videos
      );

      const assistantReply = res.reply || 'I could not generate a response.';

      // Store the five captions separately for reliable option selection.
      if (
        Array.isArray(res.captionOptions) &&
        res.captionOptions.length >= 5 &&
        attachedMedia.length > 0
      ) {
        setCaptionOptions(res.captionOptions.slice(0, 5));
        setSelectedCaption('');
        setAwaitingPublishConfirmation(false);
      }

      // No post draft is created here.
      // The draft will be created only when the user presses Post.
      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: assistantReply
        }
      ]);
    } catch (error) {
      setChatMessages([
        ...updatedHistory,
        {
          role: 'assistant',
          text: `Error: ${error.message}`
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Verify connection and prepare the post review
  const handlePreparePost = async () => {
    if (mediaList.length === 0) {
      Alert.alert('Media Required', 'Please select Posts (photo/video) or a Reel first.');
      return;
    }

    try {
      setLoading(true);
      setStatusText('Checking Instagram connection...');

      const token = await getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const accountsRes = await getInstagramAccounts(token);

      const connected = (accountsRes.accounts || []).find(
        (account) => account.connectionStatus === 'connected'
      );

      if (!connected) {
        throw new Error('Connect an Instagram Professional account before preparing a post.');
      }

      setConnectedAccount(connected);
      setPendingPost(null);
      setReviewData({ ready: true });
    } catch (error) {
      Alert.alert('Preparation Error', error.message);
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  // Upload media and publish to Instagram
  const handlePublish = async (options = {}) => {
    if (publishInProgress.current) return;

    const { mediaOverride, postTypeOverride, captionOverride, fromChat = false } = options;

    let account = pendingPost?.account || connectedAccount;

    const mediaToPublish = mediaOverride || pendingPost?.media || mediaList;
    const postTypeToPublish = postTypeOverride || pendingPost?.postType || postType;

    const finalCaption = (captionOverride !== undefined ? captionOverride : caption).trim();

    if (!mediaToPublish.length) {
      Alert.alert('Media Required', 'Select media before approving this post.');
      return;
    }

    if (!finalCaption) {
      Alert.alert('Caption Required', 'Add a caption before approving this post.');
      return;
    }

    publishInProgress.current = true;

    try {
      setLoading(true);
      setReviewData((prev) => prev || { source: 'agent' });
      setStatusText('Preparing post & checking Instagram connection...');

      const token = await getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      if (!account) {
        const accountsRes = await getInstagramAccounts(token);

        account = (accountsRes.accounts || []).find(
          (item) => item.connectionStatus === 'connected'
        );

        if (!account) {
          setReviewData(null);

          Alert.alert(
            'Instagram Not Connected',
            'Please connect your Instagram Professional account before posting.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Connect',
                onPress: () => navigation.navigate('ConnectInstagram')
              }
            ]
          );

          return;
        }

        setConnectedAccount(account);
      }

      let draftId = pendingPost?.draftId;

      if (!draftId) {
        setStatusText('Preparing post draft...');

        const draftRes = await createAgentPostDraft(token, {
          accountId: account.id,
          caption: finalCaption,
          postType: postTypeToPublish,
          mediaTypes: mediaToPublish.map((item) => (item.type === 'video' ? 'video' : 'image'))
        });

        draftId = draftRes.draft.id;
      }

      setStatusText('Uploading media to cloud & publishing to Instagram...');

      const publishResult = await approveAgentPostDraft(
        token,
        draftId,
        finalCaption,
        mediaToPublish
      );

      if (!publishResult.mediaId) {
        throw new Error('Instagram did not confirm that the post was published.');
      }

      setMediaList([]);
      setPendingPost(null);
      setLastAttached({ media: [], postType: 'POST' });
      setCaption('');
      setCaptionOptions([]);
      setSelectedCaption('');
      setAwaitingPublishConfirmation(false);
      setReviewData(null);

      if (fromChat) {
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: `Your ${
              postTypeToPublish === 'REEL'
                ? 'Reel'
                : mediaToPublish.length > 1
                ? 'Carousel post'
                : 'post'
            } has been published to Instagram!`
          }
        ]);
      }

      Alert.alert(
        'Published!',
        `Your ${
          postTypeToPublish === 'REEL'
            ? 'Reel'
            : mediaToPublish.length > 1
            ? 'Carousel post'
            : 'post'
        } has been published to Instagram.`
      );
    } catch (error) {
      if (fromChat) {
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', text: `Publish failed: ${error.message}` }
        ]);
      }

      Alert.alert('Publish Error', error.message);
    } finally {
      publishInProgress.current = false;
      setLoading(false);
      setStatusText('');
    }
  };

  const handleEditReview = () => {
    if (pendingPost) {
      setMediaList(pendingPost.media);
      setPostType(pendingPost.postType);
      setPendingPost(null);
    }

    setReviewData(null);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={styles.backButton}>Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Publish Posts</Text>
          <Text style={styles.subtitle}>Chat with InstaGPT & publish</Text>
        </View>

        {/* AI Chat Area */}
        <View style={styles.chatArea}>
          {chatMessages.map((msg, index) => (
            <View
              key={index}
              style={[
                styles.agentMessage,
                msg.role === 'user' && {
                  backgroundColor: '#EFE8FA',
                  alignSelf: 'flex-end'
                }
              ]}
            >
              {msg.media && msg.media.length > 0 && (
                <View style={{ marginBottom: 6 }}>
                  <Text style={[styles.mediaName, { fontSize: 12, marginBottom: 8 }]}>
                    {msg.postType === 'REEL'
                      ? 'Reel (1 video)'
                      : `Posts (${msg.media.length} item${msg.media.length > 1 ? 's' : ''})`}
                  </Text>

                  <View style={styles.chatMediaGrid}>
                    {msg.media.map((m, idx) => (
                      <View key={idx} style={styles.chatMediaItem}>
                        {m.type === 'video' ? (
                          <View style={[styles.chatMediaImage, styles.videoPreview]}>
                            <Ionicons name="videocam" size={24} color="#FFFFFF" />
                            <Text style={styles.videoLabel} numberOfLines={2}>
                              {m.fileName || 'Video'}
                            </Text>
                          </View>
                        ) : (
                          <Image source={{ uri: m.uri }} style={styles.chatMediaImage} />
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {msg.role === 'assistant' ? (
                <Markdown style={markdownStyles}>{msg.text || ''}</Markdown>
              ) : (
                <Text style={styles.messageText}>{msg.text || ''}</Text>
              )}
            </View>
          ))}

          {chatLoading && (
            <View style={{ alignItems: 'flex-start', marginVertical: 6 }}>
              <ActivityIndicator size="small" color="#833AB4" />
            </View>
          )}

          {pendingPost && !reviewData && (
            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => setReviewData({ source: 'agent' })}
              disabled={loading}
            >
              <Text style={styles.sendButtonText}>Review your post draft</Text>
            </TouchableOpacity>
          )}

          {/* Selected Media Previews */}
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
                        <Ionicons name="videocam" size={26} color="#FFFFFF" />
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

        {/* Chat Input with Attachment Dropdown */}
        {!reviewData && (
          <View style={styles.inputArea}>
            {attachmentMenuVisible && (
              <View style={styles.attachmentMenu}>
                <TouchableOpacity
                  style={styles.attachmentOption}
                  onPress={pickPostMedia}
                  disabled={loading}
                >
                  <Text style={styles.attachmentOptionText}>Posts</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.attachmentOption}
                  onPress={pickReelMedia}
                  disabled={loading}
                >
                  <Text style={styles.attachmentOptionText}>Reel</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.chatInputContainer}>
              {/* Attachment icon inside input */}
              <TouchableOpacity
                style={styles.attachmentIcon}
                onPress={() => setAttachmentMenuVisible(!attachmentMenuVisible)}
                disabled={loading || chatLoading}
              >
                <Ionicons name="attach" size={23} color="#5927A8" />
              </TouchableOpacity>

              <TextInput
                style={styles.input}
                placeholder="Chat here"
                placeholderTextColor="#888"
                value={chatInput}
                onChangeText={setChatInput}
                multiline
                editable={!chatLoading}
              />

              {/* Send icon */}
              <TouchableOpacity
                style={styles.sendIcon}
                onPress={handleSendChat}
                disabled={chatLoading || !chatInput.trim()}
              >
                <Ionicons
                  name="send"
                  size={21}
                  color={chatInput.trim() && !chatLoading ? '#833AB4' : '#BDBDBD'}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Verify Post Details Popup */}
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
              if (!loading) {
                setReviewData(null);
                setPendingPost(null);
                setCaption('');
              }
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
                    {(pendingPost?.postType ||
                      (mediaList.length ? postType : lastAttached.postType)) === 'REEL'
                      ? 'Reel'
                      : (pendingPost?.media?.length
                          ? pendingPost.media
                          : mediaList.length
                          ? mediaList
                          : lastAttached.media
                        ).length > 1
                      ? 'Carousel Post'
                      : 'Post'}
                  </Text>
                </Text>

                <Text style={styles.modalMeta}>
                  Account:{' '}
                  <Text style={styles.modalMetaValue}>
                    {pendingPost?.account || connectedAccount
                      ? `@${
                          (pendingPost?.account || connectedAccount).username ||
                          (pendingPost?.account || connectedAccount).instagramUserId
                        }`
                      : 'Not connected'}
                  </Text>
                </Text>

                <Text style={styles.modalMeta}>
                  Media:{' '}
                  <Text style={styles.modalMetaValue}>
                    {
                      (pendingPost?.media?.length
                        ? pendingPost.media
                        : mediaList.length
                        ? mediaList
                        : lastAttached.media
                      ).length
                    }{' '}
                    {(pendingPost?.media?.length
                      ? pendingPost.media
                      : mediaList.length
                      ? mediaList
                      : lastAttached.media
                    ).length === 1
                      ? 'item'
                      : 'items'}
                  </Text>
                </Text>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {(pendingPost?.media?.length
                    ? pendingPost.media
                    : mediaList.length
                    ? mediaList
                    : lastAttached.media
                  ).map((item, index) =>
                    item.type === 'video' ? (
                      <View
                        key={`${item.uri}-${index}`}
                        style={[
                          styles.videoPreview,
                          {
                            width: 76,
                            height: 76,
                            marginRight: 8,
                            borderRadius: 8
                          }
                        ]}
                      >
                        <Ionicons name="videocam" size={24} color="#FFFFFF" />
                      </View>
                    ) : (
                      <Image
                        key={`${item.uri}-${index}`}
                        source={{ uri: item.uri }}
                        style={{
                          width: 76,
                          height: 76,
                          marginRight: 8,
                          borderRadius: 8,
                          resizeMode: 'cover'
                        }}
                      />
                    )
                  )}
                </ScrollView>

                <Text style={styles.modalLabel}>Caption</Text>

                <TextInput
                  style={styles.modalInput}
                  value={caption}
                  onChangeText={setCaption}
                  placeholder="Add your Instagram caption"
                  placeholderTextColor="#888"
                  multiline
                  maxLength={2200}
                  editable={!loading}
                />
              </ScrollView>

              {loading && (
                <View style={styles.modalLoadingBox}>
                  <ActivityIndicator size="small" color="#833AB4" />
                  {!!statusText && <Text style={styles.modalLoadingText}>{statusText}</Text>}
                </View>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalEditButton}
                  onPress={handleEditReview}
                  disabled={loading}
                >
                  <Text style={styles.modalEditButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalPostButton}
                  onPress={handlePublish}
                  disabled={loading}
                >
                  <Text style={styles.modalPostButtonText}>{loading ? 'Posting..' : 'Post'}</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
