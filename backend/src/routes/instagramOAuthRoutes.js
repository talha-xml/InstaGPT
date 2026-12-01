const express = require('express');
const crypto = require('crypto');

const authMiddleware = require('../middleware/authMiddleware');

const {
  generateInstagramLoginUrl,
  exchangeInstagramCode,
  verifyInstagramToken,
  getAuthorizedInstagramAccounts
} = require('../services/instagramOAuthService');

const { consumeValidOAuthState } = require('../repositories/instagramOAuthRepository');
const { createInstagramAccount } = require('../repositories/instagramAccountRepository');
const { encryptToken } = require('../utils/tokenEncryption');

const router = express.Router();

// Start Instagram OAuth (requires an authenticated InstaGPT user)
router.get('/start', authMiddleware, async (req, res) => {
  try {
    const { returnUrl } = req.query;

    if (!returnUrl || typeof returnUrl !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Mobile app return URL is required.'
      });
    }

    const loginUrl = await generateInstagramLoginUrl(req.user.id, returnUrl);

    res.json({
      status: 'success',
      message: 'Instagram login URL generated successfully.',
      loginUrl
    });
  } catch (error) {
    console.error('Instagram OAuth start error:', error.message);

    res.status(500).json({
      status: 'error',
      message: 'Unable to start Instagram authentication.'
    });
  }
});

// Meta redirects here after the user completes login

router.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (!state || typeof state !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid OAuth state.'
      });
    }

    const stateHash = crypto.createHash('sha256').update(state).digest('hex');

    const oauthState = await consumeValidOAuthState(stateHash);

    if (!oauthState) {
      return res.status(400).json({
        status: 'error',
        message: 'OAuth state is invalid, expired, or already used.'
      });
    }

    if (error) {
      return res.status(400).json({
        status: 'error',
        message: 'Facebook authorization was not completed.'
      });
    }

    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Authorization code is missing.'
      });
    }

    // Exchange authorization code for Meta access token
    const tokenData = await exchangeInstagramCode(code);

    // Verify Meta access token
    const tokenInfo = await verifyInstagramToken(tokenData.accessToken);

    if (!tokenInfo.isValid || tokenInfo.appId !== process.env.META_APP_ID) {
      throw new Error('Instagram token verification failed.');
    }

    // Discover Instagram Professional accounts authorized for this login
    const accounts = await getAuthorizedInstagramAccounts(tokenData.accessToken);
    if (!accounts.length) {
      throw new Error('No linked Instagram Professional accounts were found.');
    }

    const savedAccounts = [];

    for (const account of accounts) {
      const encryptedAccessToken = encryptToken(tokenData.accessToken);

      const tokenExpiresAt = tokenInfo.expiresAt ? new Date(tokenInfo.expiresAt * 1000) : null;

      const savedAccount = await createInstagramAccount({
        userId: oauthState.user_id,
        instagramUserId: account.instagramUserId,
        username: account.username,
        accountType: account.accountType,
        encryptedAccessToken,
        tokenExpiresAt
      });

      savedAccounts.push(savedAccount);
    }

    console.log('Instagram account connection successful.');
    console.log('InstaGPT user ID:', oauthState.user_id);
    console.log('Connected Instagram accounts:', savedAccounts.length);

    const returnUrl = new URL(oauthState.return_url);
    returnUrl.searchParams.set('status', 'success');

    return res.redirect(returnUrl.toString());
  } catch (error) {
    console.error('Instagram OAuth callback error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Instagram authentication could not be completed.'
    });
  }
});

module.exports = router;
