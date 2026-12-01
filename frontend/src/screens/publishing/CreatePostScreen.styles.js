import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101010'
  },
  content: {
    flexGrow: 1,
    padding: 20
  },
  header: {
    marginBottom: 25
  },
  backButton: {
    color: '#aaa',
    fontSize: 15,
    marginBottom: 20
  },
  title: {
    color: '#fff',
    fontSize: 25,
    fontWeight: 'bold'
  },
  subtitle: {
    color: '#999',
    fontSize: 14,
    marginTop: 5
  },
  chatArea: {
    flex: 1,
    marginBottom: 20
  },
  agentMessage: {
    backgroundColor: '#242424',
    padding: 15,
    borderRadius: 12,
    alignSelf: 'flex-start',
    maxWidth: '90%'
  },
  agentLabel: {
    color: '#a78bfa',
    fontWeight: 'bold',
    marginBottom: 7
  },
  messageText: {
    color: '#eee',
    fontSize: 15,
    lineHeight: 22
  },
  mediaContainer: {
    marginTop: 20,
    backgroundColor: '#242424',
    padding: 12,
    borderRadius: 12
  },
  preview: {
    width: 220,
    height: 220,
    borderRadius: 8,
    resizeMode: 'cover'
  },
  mediaName: {
    color: '#eee',
    fontSize: 14
  },
  removeMedia: {
    color: '#ff7777',
    marginTop: 10
  },
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 15
  },
  mediaButton: {
    backgroundColor: '#292929',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12
  },
  mediaButtonText: {
    color: '#ddd',
    fontSize: 14
  },
  input: {
    backgroundColor: '#242424',
    color: '#fff',
    padding: 14,
    borderRadius: 10,
    minHeight: 90,
    textAlignVertical: 'top',
    fontSize: 15
  },
  sendButton: {
    backgroundColor: '#7c3aed',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15
  }
});
