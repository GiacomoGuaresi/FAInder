const pkg = require('./package.json');

module.exports = {
  expo: {
    name: "FAInder",
    slug: "FAI-nder",
    version: pkg.version,

    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "fainder",
    userInterfaceStyle: "light",
    newArchEnabled: true,

    jsEngine: "hermes",

    updates: {
      enabled: false
    },

    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.jack-up98.fainder"
    },

    android: {
      package: "com.jack_up98.fainder",
      versionCode: Number(process.env.ANDROID_VERSION_CODE || 1),
      icon: "./assets/images/icon.png",

      adaptiveIcon: {
        foregroundImage: "./assets/images/android-icon-foreground.png"
      },
      predictiveBackGestureEnabled: true,
      fileSystemAuthority: "com.jack_up98.fainder.filesystem"
    },

    web: {
      output: "static",
      favicon: "./assets/images/favicon.png"
    },

    plugins: [
      "expo-router",
      "expo-font",
      "expo-image",
      "expo-status-bar",
      "expo-web-browser",
      "@react-native-community/datetimepicker",
      [
        "expo-image-picker",
        {
          photosPermission: "FAInder accede alle foto per caricare l'immagine della tua tessera FAI.",
          cameraPermission: "FAInder usa la fotocamera per fotografare la tua tessera FAI.",
          microphonePermission: false
        }
      ],
      [
        "expo-location",
        {
          locationWhenInUsePermission: "FAInder usa la posizione per centrare la mappa sui luoghi FAI vicini a te."
        }
      ],
      [
        "@maplibre/maplibre-react-native",
        {
          android: {
            nativeVariant: "opengl",
            locationEngine: "default"
          }
        }
      ],
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000"
          }
        }
      ]
    ],

    experiments: {
      typedRoutes: true,
      reactCompiler: true
    },

    extra: {
      eas: {
        projectId: "2901ca88-27e2-4070-b8ea-3f9b77de1994"
      }
    }
  }
};
