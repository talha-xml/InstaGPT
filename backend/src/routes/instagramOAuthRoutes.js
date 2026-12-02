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

const renderErrorHtml = (title, message) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F8F5FF; margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
    .card { background: #fff; border-radius: 16px; padding: 28px 24px; max-width: 400px; width: 100%; text-align: center; box-shadow: 0 4px 20px rgba(89, 39, 168, 0.12); }
    .badge { display: inline-block; background: #FCEAF3; color: #C13584; font-weight: 700; font-size: 12px; padding: 6px 12px; border-radius: 20px; margin-bottom: 14px; }
    h1 { color: #392344; font-size: 20px; margin: 0 0 10px; }
    p { color: #666; font-size: 15px; line-height: 1.5; margin: 0 0 20px; }
    .hint { font-size: 13px; color: #888; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Connection Issue</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <div class="hint">You can close this tab and return to the InstaGPT app.</div>
  </div>
</body>
</html>`;

router.get('/callback', async (req, res) => {
  let oauthState = null;

  try {
    const { code, state, error } = req.query;

    if (!state || typeof state !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid OAuth state.'
      });
    }

    const stateHash = crypto.createHash('sha256').update(state).digest('hex');

    oauthState = await consumeValidOAuthState(stateHash);

    if (!oauthState) {
      return res
        .status(400)
        .send(
          renderErrorHtml(
            'Session Expired',
            'This Instagram login link has expired or was already used. Please go back to InstaGPT and try again.'
          )
        );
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

    const friendlyMessage = error.message?.includes('already connected to another InstaGPT user')
      ? 'This Instagram account is already connected to another InstaGPT user.'
      : 'Instagram authentication could not be completed. Please try again.';

    if (oauthState?.return_url) {
      const returnUrl = new URL(oauthState.return_url);
      returnUrl.searchParams.set('status', 'error');
      returnUrl.searchParams.set('message', friendlyMessage);
      return res.redirect(returnUrl.toString());
    }

    return res.status(400).send(renderErrorHtml('Connection Failed', friendlyMessage));
  }
});

module.exports = router;
