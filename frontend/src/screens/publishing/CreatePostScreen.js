import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import styles from './CreatePostScreen.styles';

export default function CreatePostScreen({ navigation }) {
  const [media, setMedia] = useState(null);
  const [message, setMessage] = useState('');

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: false,
      quality: 1
    });

    if (!result.canceled) {
      setMedia(result.assets[0]);
    }
  };

  const handleSend = () => {
    if (!media && !message.trim()) {
      Alert.alert('Empty message', 'Please select media or enter a message.');
      return;
    }

    // AI conversation integration will be added next.
    Alert.alert('Ready', 'Your input is ready for the AI assistant.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Create Post</Text>
        <Text style={styles.subtitle}>Your AI publishing assistant</Text>
      </View>

      <View style={styles.chatArea}>
        <View style={styles.agentMessage}>
          <Text style={styles.agentLabel}>InstaGPT</Text>
          <Text style={styles.messageText}>
            Hi! Select a photo or video and tell me what you'd like to post. I can help prepare your
            caption and hashtags.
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

            <TouchableOpacity onPress={() => setMedia(null)}>
              <Text style={styles.removeMedia}>Remove media</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.inputArea}>
        <TouchableOpacity style={styles.mediaButton} onPress={pickMedia}>
          <Text style={styles.mediaButtonText}>+ Add Photo / Video</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Tell me what you want to post..."
          placeholderTextColor="#888"
          value={message}
          onChangeText={setMessage}
          multiline
        />

        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
