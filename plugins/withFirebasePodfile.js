const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withFirebasePodfile(config) {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const podfile = path.join(config.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfile, 'utf8');
      
      // Add the Firebase static framework variable to the top of the Podfile
      // React Native Firebase requires this when using static frameworks.
      if (!contents.includes('$RNFirebaseAsStaticFramework = true')) {
        contents = `$RNFirebaseAsStaticFramework = true\n` + contents;
      }

      fs.writeFileSync(podfile, contents);
      return config;
    },
  ]);
};
