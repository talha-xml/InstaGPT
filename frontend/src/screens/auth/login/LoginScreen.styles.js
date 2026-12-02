import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9FC'
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 25
  },

  header: {
    marginBottom: 30
  },

  logo: {
    fontSize: 34,
    fontWeight: '800',
    color: '#C13584',
    marginBottom: 28,
    letterSpacing: -1
  },

  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: '#262626',
    letterSpacing: -0.6
  },

  subtitle: {
    fontSize: 14,
    color: '#8E8E8E',
    marginTop: 9,
    lineHeight: 21
  },

  form: {
    width: '100%'
  },

  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#383044',
    marginBottom: 8,
    marginTop: 15
  },

  input: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCEB',
    borderRadius: 13,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#262626'
  },

  error: {
    color: '#D93055',
    fontSize: 13,
    marginTop: 12
  },

  button: {
    height: 54,
    backgroundColor: '#C13584',
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 27,
    shadowColor: '#C13584',
    shadowOffset: {
      width: 0,
      height: 5
    },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3
  },

  footer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 27,
    gap: 6
  },

  footerText: {
    fontSize: 14,
    color: '#8E8E8E'
  },

  link: {
    fontSize: 14,
    color: '#C13584',
    fontWeight: '800'
  },

  passwordContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCEB',
    borderRadius: 13
  },

  passwordInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#262626'
  },

  eyeButton: {
    height: '100%',
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

export default styles;
