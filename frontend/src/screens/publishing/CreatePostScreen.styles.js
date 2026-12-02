import { StyleSheet } from 'react-native';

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
    borderColor: '#F0E5F0'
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

  mediaContainer: {
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0E5F0'
  },

  // Selected media grid
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12
  },

  mediaItem: {
    width: '48.5%',
    aspectRatio: 1,
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3EAF1',
    marginBottom: 10
  },

  preview: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    resizeMode: 'cover'
  },

  videoPreview: {
    backgroundColor: '#833AB4',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12
  },

  videoLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8
  },

  // Cross button on each media item
  removeMediaButton: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 3
  },

  // Retained existing styles
  mediaName: {
    color: '#383044',
    fontSize: 14
  },

  removeMedia: {
    color: '#D04444',
    marginTop: 10
  },

  inputArea: {
    borderTopWidth: 1,
    borderTopColor: '#F0E5F0',
    paddingTop: 15
  },

  mediaButton: {
    backgroundColor: '#FCE8F3',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12
  },

  mediaButtonText: {
    color: '#C13584',
    fontSize: 14,
    fontWeight: '600'
  },

  input: {
    backgroundColor: '#FFFFFF',
    color: '#262626',
    padding: 14,
    borderRadius: 12,
    minHeight: 90,
    textAlignVertical: 'top',
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#EAD5E5'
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
