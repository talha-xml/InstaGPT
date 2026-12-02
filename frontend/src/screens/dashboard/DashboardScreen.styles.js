import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9FC'
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 30
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  logo: {
    fontSize: 27,
    fontWeight: '800',
    color: '#C13584',
    letterSpacing: -0.7
  },

  tagline: {
    fontSize: 12,
    color: '#8E8E8E',
    marginTop: 3
  },

  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#833AB4',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#F2DDF0'
  },

  profileInitial: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800'
  },

  profileContainer: {
    position: 'relative',
    zIndex: 10
  },

  dropdownMenu: {
    position: 'absolute',
    top: 52,
    right: 0,
    width: 165,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    paddingVertical: 6,
    elevation: 7,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 7,
    borderWidth: 1,
    borderColor: '#F0E5F0'
  },

  dropdownUserHeader: {
    paddingVertical: 11,
    paddingHorizontal: 15
  },

  dropdownUserName: {
    fontSize: 13,
    color: '#8E8E8E',
    fontWeight: '600'
  },

  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15
  },

  dropdownText: {
    fontSize: 14,
    color: '#383044',
    fontWeight: '600'
  },

  logoutText: {
    fontSize: 14,
    color: '#D93055',
    fontWeight: '700'
  },

  dropdownDivider: {
    height: 1,
    backgroundColor: '#F0E5F0'
  },

  welcomeSection: {
    marginTop: 32,
    marginBottom: 22
  },

  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#262626',
    letterSpacing: -0.5
  },

  welcomeSubtitle: {
    fontSize: 13,
    color: '#8E8E8E',
    marginTop: 6,
    lineHeight: 20
  },

  accountCard: {
    backgroundColor: '#F4E8F5',
    borderRadius: 17,
    padding: 19,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EBD9EF'
  },

  agentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 19,
    borderWidth: 1,
    borderColor: '#F0E5F0',
    marginBottom: 26,
    shadowColor: '#833AB4',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#383044'
  },

  statusBadge: {
    backgroundColor: '#FCE8F3',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20
  },

  statusText: {
    fontSize: 10,
    color: '#C13584',
    fontWeight: '800'
  },

  connectedBadge: {
    backgroundColor: '#E6F4EA'
  },

  connectedText: {
    color: '#20834B'
  },

  pausedBadge: {
    backgroundColor: '#F1EDF3',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20
  },

  pausedText: {
    fontSize: 10,
    color: '#81788F',
    fontWeight: '800'
  },

  cardDescription: {
    fontSize: 12,
    color: '#81788F',
    lineHeight: 20,
    marginTop: 13,
    marginBottom: 16
  },

  primaryButton: {
    backgroundColor: '#C13584',
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center',
    shadowColor: '#C13584',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 2
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800'
  },

  disabledButton: {
    backgroundColor: '#EEE8F0',
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center'
  },

  disabledButtonText: {
    color: '#A39BAB',
    fontSize: 13,
    fontWeight: '700'
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#262626',
    marginBottom: 14
  },

  statsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F0E5F0'
  },

  statNumber: {
    fontSize: 25,
    fontWeight: '800'
  },

  statLabel: {
    fontSize: 10,
    color: '#8E8E8E',
    marginTop: 5
  },

  purpleText: {
    color: '#833AB4'
  },

  pinkText: {
    color: '#C13584'
  },

  orangeText: {
    color: '#E46B32'
  },

  managementContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12
  },

  managementCard: {
    width: '48%',
    minHeight: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0E5F0',
    justifyContent: 'center',
    shadowColor: '#833AB4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1
  },

  managementTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#383044'
  },

  managementDescription: {
    fontSize: 11,
    color: '#8E8E8E',
    marginTop: 7,
    lineHeight: 16
  },

  footer: {
    fontSize: 10,
    color: '#A39BAB',
    textAlign: 'center',
    marginTop: 27
  }
});

export default styles;
