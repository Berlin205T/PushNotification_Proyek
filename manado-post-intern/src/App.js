// @ts-check
/* eslint-disable prettier/prettier */

/*
 * ██████╗  ██████╗     ███╗   ██╗  ██████╗  ████████╗     ██████╗ ██╗  ██╗  █████╗  ███╗   ██╗ ██████╗  ███████╗
 * ██╔══██╗██╔═══██╗    ████╗  ██║ ██╔═══██╗ ╚══██╔══╝    ██╔════╝ ██║  ██║ ██╔══██╗ ████╗  ██║██╔════╝  ██╔════╝
 * ██║  ██║██║   ██║    ██╔██╗ ██║ ██║   ██║    ██║       ██║      ███████║ ███████║ ██╔██╗ ██║██║  ███╗ █████╗
 * ██║  ██║██║   ██║    ██║╚██╗██║ ██║   ██║    ██║       ██║      ██╔══██║ ██╔══██║ ██║╚██╗██║██║   ██║ ██╔══╝
 * ██████╔╝╚██████╔╝    ██║ ╚████║ ╚██████╔╝    ██║       ╚██████╗ ██║  ██║ ██║  ██║ ██║ ╚████║╚██████╔╝ ███████╗
 * ╚═════╝  ╚═════╝     ╚═╝  ╚═══╝  ╚═════╝     ╚═╝        ╚═════╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═══╝ ╚═════╝  ╚══════╝
 *
 * ████████╗ ██╗  ██╗ ███████╗     ██████╗  ██████╗ ██████╗  ███████╗
 * ╚══██╔══╝ ██║  ██║ ██╔════╝    ██╔════╝ ██╔═══██╗██╔══██╗ ██╔════╝
 *    ██║    ███████║ █████╗      ██║      ██║   ██║██║  ██║ █████╗
 *    ██║    ██╔══██║ ██╔══╝      ██║      ██║   ██║██║  ██║ ██╔══╝
 *    ██║    ██║  ██║ ███████╗    ╚██████╗ ╚██████╔╝██████╔╝ ███████╗
 *    ╚═╝    ╚═╝  ╚═╝ ╚══════╝     ╚═════╝  ╚═════╝ ╚═════╝  ╚══════╝
 *
 * ███████╗  ██████╗ ██████╗  ███╗   ███╗  █████╗  ████████╗ ████████╗ ██╗ ███╗   ██╗  ██████╗
 * ██╔════╝ ██╔═══██╗██╔══██╗ ████╗ ████║ ██╔══██╗ ╚══██╔══╝ ╚══██╔══╝ ██║ ████╗  ██║ ██╔════╝
 * █████╗   ██║   ██║██████╔╝ ██╔████╔██║ ███████║    ██║       ██║    ██║ ██╔██╗ ██║ ██║  ███╗
 * ██╔══╝   ██║   ██║██╔══██╗ ██║╚██╔╝██║ ██╔══██║    ██║       ██║    ██║ ██║╚██╗██║ ██║   ██║
 * ██║      ╚██████╔╝██║  ██║ ██║ ╚═╝ ██║ ██║  ██║    ██║       ██║    ██║ ██║ ╚████║ ╚██████╔╝
 * ╚═╝       ╚═════╝ ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝    ╚═╝       ╚═╝    ╚═╝ ╚═╝  ╚═══╝  ╚═════╝
 *
 * please disable Prettier and ESLint plugins
 * before making changes and saving
 */

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import dynamicLinks, {
  FirebaseDynamicLinksTypes,
} from "@react-native-firebase/dynamic-links";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import {
  createNavigationContainerRef,
  NavigationContainer,
} from "@react-navigation/native";
import axios from "axios";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import EncryptedStorage from "react-native-encrypted-storage";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Provider } from "react-redux";
import { authConfig, authData, auth as promediaAuth } from "./api";
import { SnackbarNotification } from "./components";
import ErrorNotification from "./components/atoms/ErrorNotification";
import { AdsProvider } from "./context/AdsContext";
import { AuthProvider } from "./context/AuthContext";
import { ErrorNotificationProvider } from "./context/ErrorNotificationContext";
import { MPDigitalProvider } from "./context/MPDigitalContext";
import { SnackbarProvider } from "./context/SnackbarContext";
import { store } from "./redux/store";
import Routes from "./routes";
import linking from "./utils/linking";
// @ts-ignore
import VersionCheck from "react-native-version-check";
import DeviceInfo from "react-native-device-info";
import database from "@react-native-firebase/database";
import UpdateAlert from "./components/molecules/UpdateAlert";
import { StatusBarProvider } from "./context/StatusBarContext";
import { NewsProvider } from "./context/NewsContext";

/**
 * @typedef {{
 * access_token: string,
 * refresh_token: string,
 * token_type: string,
 * expires_in: number,
 * }} PromediaAuthResponse
 */

/** @type {ReturnType<typeof createNavigationContainerRef<import('./routes').RoutesParam>>} */
const navigationRef = createNavigationContainerRef();

GoogleSignin.configure({
  webClientId:
    "634056903337-cdgb9umgd2g4std6bk9bb5qio40c5jf6.apps.googleusercontent.com",
});

export const APP_VERSION = "3.3.2";

const App = () => {
  const playStoreUrl =
    "https://play.google.com/store/apps/details?id=com.mp.manadopost&pcampaignid=web_share";
  const appState = useRef(AppState.currentState);
  const appStoreUrl = "https://apps.apple.com/app/id6742392388";
  const [showUpdateAlert, setShowUpdateAlert] = useState(false);

  /** @param {PromediaAuthResponse} detail */
  const storeSession = async (detail) => {
    try {
      await EncryptedStorage.setItem("detail", JSON.stringify(detail));
    } catch (error) {
      console.log(error);
    }
  };

  const checkForSpecificVersion = async () => {
    try {
      /** @type {string} */
      // Get current version
      const currentVersion =
        Platform.OS === "ios"
          ? DeviceInfo.getVersion()
          : APP_VERSION;

      // Get latest version from Firebase
      // const configSnapshot = await database()
      //   .ref("config/latestVersion")
      //   .once("value");
      const configSnapshot = await database()
        .ref(`config/latestVer/${Platform.OS === "ios" ? "ios" : "android"}`)
        .once("value");

      /** @type {string | null} */
      const latestVersion = configSnapshot.val();

      if (!latestVersion) {
        console.log("Failed to fetch latest version from database");
        return;
      }

      const currVerSplits = currentVersion.split(".").map((e) => parseInt(e));
      const lastVerSplits = latestVersion.split(".").map((e) => parseInt(e));

      let versionSupported = true;

      //sequentially checks major, minor, and patch.
      for (let i = 0; i < 3; i++) {
        if (currVerSplits[i] > lastVerSplits[i])
          break;

        if (currVerSplits[i] < lastVerSplits[i]) {
          versionSupported = false;
          break;
        }
      }

      if (!versionSupported) {
        setShowUpdateAlert(true);
      }
    } catch (error) {
      console.log("Error checking version:", error);
    }
  };
  const handleUpdate = async () => {
    try {
      await Linking.openURL(Platform.OS === "ios" ? appStoreUrl : playStoreUrl);
      BackHandler.exitApp();
    } catch (err) {
      const error = !(err instanceof Error) ? new Error(String(err)) : err;
      console.error(
        "[App] Failed to open URL:",
        error.message,
        "\n\nstacktrace:",
        error.stack
      );
    }
  };

  useEffect(() => {
    // axios
    //   .post(promediaAuth, authData, authConfig)
    //   .then((response) => {
    //     const session = response.data.data.detail;
    //     storeSession(session);
    //   })
    //   .catch((error) => {
    //     console.log(error);
    //   });

    checkForSpecificVersion();

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        checkForSpecificVersion();
      }

      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    /** @param {FirebaseDynamicLinksTypes.DynamicLink | null} link */
    const handleDynamicLink = (link) => {
      if (!link)
        return console.log(
          `[App] handleDynamicLink: link data is null, doing nothing!`
        );

      console.log(`[App] handleDynamicLink: ${link.url}`);

      if (!link.url)
        return console.log(
          `[App] handleDynamicLink: link url is null, doing nothing!`
        );

      if (!navigationRef.isReady())
        return console.log(
          `[App] handleDynamicLink: navigation ref isn't ready!`
        );

      const postID = link.url.split("/").pop();
      navigationRef.navigate("HomeTab", {
        screen: "Forum",
        params: { id: postID },
      });
    };

    const unsubscribe = dynamicLinks().onLink(handleDynamicLink);
    dynamicLinks().getInitialLink().then(handleDynamicLink);

    return () => unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBarProvider>
        <ErrorNotificationProvider>
          <AuthProvider>
            <AdsProvider>
              <MPDigitalProvider>
                <Provider store={store}>
                  <SnackbarProvider>
                    <NewsProvider>
                      <GestureHandlerRootView
                        style={styles.gestureHandlerRootView}
                      >
                        <BottomSheetModalProvider>
                          <ErrorNotification />
                          <NavigationContainer linking={linking}>
                            <View style={styles.container}>
                              <Routes />
                              <SnackbarNotification />
                              <ErrorNotification />
                            </View>
                          </NavigationContainer>
                        </BottomSheetModalProvider>
                      </GestureHandlerRootView>
                    </NewsProvider>
                  </SnackbarProvider>
                </Provider>
              </MPDigitalProvider>
            </AdsProvider>
          </AuthProvider>
          <UpdateAlert visible={showUpdateAlert} onUpdate={handleUpdate} />
        </ErrorNotificationProvider>
      </StatusBarProvider>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  gestureHandlerRootView: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
});
