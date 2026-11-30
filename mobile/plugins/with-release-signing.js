const fs = require('fs');
const path = require('path');
const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Signs release builds with the Play Store upload key instead of the debug key.
 * The key and its password live outside the repo, in a properties file (default C:/Users/jagad/localty-keys/upload-key.properties,
 * or the path in LOCALTY_UPLOAD_PROPS). Without that file, release builds fall back to the debug key, which Play rejects.
 */
const DEFAULT_PROPS = 'C:/Users/jagad/localty-keys/upload-key.properties';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    const propsPath = (process.env.LOCALTY_UPLOAD_PROPS || DEFAULT_PROPS).replace(/\\/g, '/');
    if (!fs.existsSync(path.normalize(propsPath))) return mod;
    let gradle = mod.modResults.contents;
    if (gradle.includes('localtyUpload')) return mod;

    gradle = gradle.replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        localtyUpload {
            def props = new Properties()
            file('${propsPath}').withInputStream { props.load(it) }
            storeFile file(props['LOCALTY_UPLOAD_STORE_FILE'])
            storePassword props['LOCALTY_UPLOAD_STORE_PASSWORD']
            keyAlias props['LOCALTY_UPLOAD_KEY_ALIAS']
            keyPassword props['LOCALTY_UPLOAD_KEY_PASSWORD']
        }
`
    );
    gradle = gradle.replace(/(release \{[\s\S]*?)signingConfig signingConfigs\.debug/, '$1signingConfig signingConfigs.localtyUpload');
    mod.modResults.contents = gradle;
    return mod;
  });
};
