import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F5FF'
  },
  content: {
    flex: 1,
    padding: 20
  },
  backButton: {
    color: '#7c3aed',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#392344',
    marginBottom: 24
  },
  dangerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F5C6D6'
  },
  dangerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#C1355B',
    marginBottom: 8
  },
  dangerDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 19,
    marginBottom: 16
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#392344',
    marginBottom: 6
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#FAFAFA',
    color: '#222',
    marginBottom: 16
  },
  deleteButton: {
    backgroundColor: '#C1355B',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center'
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15
  }
});

export default styles;

