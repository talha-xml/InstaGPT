import { StyleSheet } from 'react-native';

export const markdownStyles = {
  body: {
    color: '#262626',
    fontSize: 14,
    lineHeight: 22
  },

  heading1: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#262626',
    marginBottom: 8
  },

  heading2: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#262626',
    marginBottom: 6
  },

  heading3: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#262626',
    marginBottom: 5
  },

  strong: {
    fontWeight: 'bold',
    color: '#262626'
  },

  em: {
    fontStyle: 'italic'
  },

  bullet_list: {
    marginVertical: 5
  },

  ordered_list: {
    marginVertical: 5
  },

  list_item: {
    marginVertical: 3
  },

  paragraph: {
    marginVertical: 4
  },

  code_inline: {
    backgroundColor: '#F2EAF2',
    color: '#833AB4',
    paddingHorizontal: 4
  },

  fence: {
    backgroundColor: '#F5F1F8',
    padding: 10,
    borderRadius: 8
  },

  blockquote: {
    backgroundColor: '#F7F1FA',
    borderLeftColor: '#833AB4',
    borderLeftWidth: 3,
    paddingHorizontal: 10
  },

  link: {
    color: '#833AB4',
    textDecorationLine: 'underline'
  }
};

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9FC'
  },

  content: {
    flexGrow: 1,
    padding: 20
  },

  header: {
    marginBottom: 25
  },

  backButton: {
    color: '#8E8E8E',
    fontSize: 15,
    marginBottom: 20
  },

  title: {
    color: '#262626',
    fontSize: 25,
    fontWeight: 'bold'
  },

  subtitle: {
    color: '#8E8E8E',
    fontSize: 14,
    marginTop: 5
  },

  chatArea: {
    flex: 1,
    marginBottom: 20
  },

  agentMessage: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 16,
    alignSelf: 'flex-start',
    maxWidth: '90%',
    borderWidth: 1,
    borderColor: '#F0E5F0',
    marginVertical: 6
  },

  agentLabel: {
    color: '#C13584',
    fontWeight: 'bold',
    marginBottom: 7
  },

  messageText: {
    color: '#383044',
    fontSize: 15,
    lineHeight: 22
  },

  // Selected media container
  mediaContainer: {
    width: '100%',
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0E5F0'
  },

  mediaGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginTop: 12
  },

  mediaItem: {
    width: '31.8%',
    aspectRatio: 1,
    marginRight: '1.5%',
    marginBottom: 8,
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F3EAF1'
  },

  preview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },

  videoPreview: {
    backgroundColor: '#833AB4',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 5
  },

  videoLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 5
  },

  removeMediaButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 3
  },

  mediaName: {
    color: '#383044',
    fontSize: 14
  },

  removeMedia: {
    color: '#D04444',
    marginTop: 10
  },

  // Chat input area
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: '#F0E5F0',
    paddingTop: 15,
    position: 'relative',
    overflow: 'visible'
  },

  // Square grid for media displayed inside chat messages
  chatMediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    gap: 6
  },

  chatMediaItem: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F3EAF1'
  },

  chatMediaImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },

  // Compact attachment dropdown
  attachmentMenu: {
    position: 'absolute',
    bottom: 68,
    left: 10,
    minWidth: 105,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5DCF5',
    overflow: 'hidden',
    zIndex: 1000,
    elevation: 10
  },

  attachmentOption: {
    paddingVertical: 11,
    paddingHorizontal: 16
  },

  attachmentOptionText: {
    color: '#5927A8',
    fontWeight: '600',
    fontSize: 14
  },

  // ChatGPT-style input container
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAD5E5',
    borderRadius: 25,
    paddingHorizontal: 10,
    minHeight: 52
  },

  // Attachment icon inside the input
  attachmentIcon: {
    width: 34,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center'
  },

  input: {
    flex: 1,
    color: '#262626',
    paddingVertical: 12,
    paddingHorizontal: 5,
    minHeight: 48,
    maxHeight: 120,
    textAlignVertical: 'center',
    fontSize: 15,
    borderWidth: 0
  },

  // Send icon
  sendIcon: {
    width: 36,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center'
  },

  sendButton: {
    backgroundColor: '#C13584',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12
  },

  sendButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15
  },

  // Review modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },

  modalCard: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8
  },

  modalScrollContent: {
    paddingBottom: 10
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#C13584',
    marginBottom: 14,
    textAlign: 'center'
  },

  modalMeta: {
    fontSize: 14,
    color: '#8E8E8E',
    marginBottom: 6
  },

  modalMetaValue: {
    color: '#262626',
    fontWeight: '600'
  },

  modalLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#833AB4',
    marginTop: 12,
    marginBottom: 6
  },

  modalInput: {
    borderWidth: 1,
    borderColor: '#EAD5E5',
    borderRadius: 10,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#262626',
    backgroundColor: '#FFFAFD'
  },

  modalLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCE8F3',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    gap: 10
  },

  modalLoadingText: {
    fontSize: 13,
    color: '#C13584',
    fontWeight: '500',
    flexShrink: 1
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16
  },

  modalEditButton: {
    flex: 1,
    backgroundColor: '#FCE8F3',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },

  modalEditButtonText: {
    color: '#C13584',
    fontWeight: 'bold',
    fontSize: 15
  },

  modalPostButton: {
    flex: 1,
    backgroundColor: '#C13584',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },

  modalPostButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15
  }
});
