import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9FC'
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 35
  },

  header: {
    alignItems: 'center',
    marginBottom: 32
  },

  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#FCE8F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },

  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#262626',
    textAlign: 'center',
    marginBottom: 9
  },

  subtitle: {
    fontSize: 14,
    color: '#8E8E8E',
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: 12
  },

  accountSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#F0E5F0'
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#383044'
  },

  countBadge: {
    backgroundColor: '#FCE8F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20
  },

  countText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#C13584'
  },

  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFAFD',
    borderWidth: 1,
    borderColor: '#F3E7F0',
    borderRadius: 13,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8
  },

  accountIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FCE8F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11
  },

  accountInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center'
  },

  accountUsername: {
    fontSize: 14,
    fontWeight: '700',
    color: '#383044'
  },

  accountStatus: {
    fontSize: 12,
    color: '#8E8E8E'
  },

  connectedLabel: {
    backgroundColor: '#E5F7ED',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20
  },

  connectedLabelText: {
    color: '#20834B',
    fontSize: 10,
    fontWeight: '700'
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 25
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#383044',
    marginBottom: 6
  },

  emptyDescription: {
    fontSize: 13,
    color: '#8E8E8E',
    textAlign: 'center',
    lineHeight: 20
  },

  buttonContainer: {
    gap: 12,
    marginTop: 2
  },

  button: {
    backgroundColor: '#C13584',
    minHeight: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    flexDirection: 'row'
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },

  secondaryButton: {
    backgroundColor: '#FFFFFF',
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EAD5E5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18
  },

  secondaryButtonText: {
    color: '#C13584',
    fontSize: 14,
    fontWeight: '700'
  },

  dangerButton: {
    backgroundColor: '#FFF1F1',
    minHeight: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18
  },

  dangerButtonText: {
    color: '#D04444',
    fontSize: 14,
    fontWeight: '700'
  },

  disabledButton: {
    opacity: 0.55
  },

  loader: {
    marginTop: 24
  },

  footer: {
    marginTop: 28,
    alignItems: 'center'
  },

  footerText: {
    fontSize: 12,
    color: '#A39BAB',
    textAlign: 'center'
  }
});

export default styles;
