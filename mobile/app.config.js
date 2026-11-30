const fs = require('fs');
const path = require('path');

/**
 * app.json plus phone alerts. Alerts while the app is closed need Firebase: put the file Firebase gives you
 * (google-services.json, from Project settings -> Your apps -> the Android app in.localty.app) in this folder and
 * the build picks it up. Without it the app still builds and works; it just cannot receive alerts while closed.
 */
module.exports = ({ config }) => {
  const hasFirebase = fs.existsSync(path.join(__dirname, 'google-services.json'));
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};
