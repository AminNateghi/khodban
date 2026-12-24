const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withAndroidReleaseSigning(config) {
    return withAppBuildGradle(config, (config) => {
        const signingConfig = `
def selectedAbis = (project.findProperty("reactNativeArchitectures") ?:
    "armeabi-v7a,arm64-v8a,x86,x86_64")
    .toString()
    .split(",")
    .collect { it.trim() }
    .findAll { !it.isEmpty() }

if (selectedAbis.isEmpty()) {
    throw new GradleException("No Android architectures specified!")
}

android {
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            shrinkResources true

            ndk {
                abiFilters(*selectedAbis)
            }
        }
    }
}
`;

        config.modResults.contents += signingConfig;

        return config;
    });
};
