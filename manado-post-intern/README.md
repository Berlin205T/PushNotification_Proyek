![Project Screenshot](docs/project_screenshot.png)

Bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Manado Post Mobile App

> **Note**: Furrst to React Native? Then you better do [>> Set Up Your Laptop/PC for React Native <<](https://reactnative.dev/docs/set-up-your-environment) before you start doing anything.

To run this project, follow the following steps:

## Step 1: Install Dependencies

> **Note**: This project uses Yarn and **not NPM**. Setup yarn first: [>> Install Yarn Here <<](https://classic.yarnpkg.com/en/docs/install) before continuing.

First install the deps, run these:

```sh
# DO NOT use `npm install`

# instead do this
yarn install
```

## Step 2: Make sure The `Files` exists

Make sure Debug Keystore and Google Services keys is placed on `android/` folder, ask the **Core Developers** for the files if you don't have it yet.

## Step 3: Follow this Ritual to run the App

Several things to note when running the app to minimize the chance of it bugging out:

### On Windows

#### `1. Nuke the cursed .cxx folder (if exists)`
Or do you use regular CMD? (usually on windows 10)
```sh
# remove .cxx folder in android if exists
rmdir /s /q ".\android\app\.cxx"
```
Or do you use Windows PowerShell? **(it's when your CMD background is blue, or if you use VSCode, Google Antigravity, Cursor, etc.)**
```powershell
# remove .cxx folder in android if exists
Remove-Item -Path ".\android\app\.cxx" -Recurse -Force
```

#### `2. Make the project holy and sterile`
Now we need to slap gradlew till it's clean
```sh
# Make gradlew clean themselves to be as holy or holier than thou

# go into android folder
cd android
# run this thing
.\gradlew.bat clean
# get out of android folder (important)
cd ..
```

#### `3. Run the App`
You're on PowerShell? (the blue CMD or you're using terminal from VSCode)
```sh
# For this one you WILL NEED to switch from PowerShell to CMD to minimize potential for errors/mess up

cmd
```
Now connect your phone to your Laptop/PC and make sure that ADB has recognized it
> **Note**: If you haven't setup ADB, then [>> Setup ADB Here <<](https://share.google/aimode/lOt9EcKtV2h1D9W7D) before continuing.

> **Note**: You also might need to enable Developer Options and then enable **USB Debugging** on your Android Phone.
```sh
# make sure your phone says 'device' in the list and not 'unauthorized' or anything else
adb device
```
You should see your device listed as "device". If it says "unauthorized", check your phone for a prompt and authorize.

Now run the app
```
npx react-native run-android
```

### On Linux

#### `1. Nuke the cursed .cxx folder (if exists)`
Open a terminal and run:
```sh
# Remove the build artifacts if they exist
rm -rf android/app/.cxx
```

#### `2. Make the project holy and sterile`
Now we need to slap gradlew till it's clean
```sh
cd android
./gradlew clean
cd ..
```

#### `3. Run the App`
Now connect your phone to your Laptop/PC and make sure that ADB has recognized it
> **Note**: If you haven't setup ADB, then run `sudo apt install android-tools` **(for Debian-based distros like Ubuntu, Linux Mint, Pop_OS, etc)** or run whatever package manager command for your distro to install `android-tools` package before continuing.

> **Note**: You also might need to enable Developer Options and then enable **USB Debugging** on your Android Phone.
```sh
adb devices
```
You should see your device listed as "device". If it says "unauthorized", check your phone for a prompt and authorize.

Now run the app

```sh
npx react-native run-android
```

If you encounter permission issues with gradlew, you may need to give it execute permissions:
```sh
chmod +x android/gradlew
```

### On Macs

#### `1. Nuke the cursed .cxx folder (if exists)`
Open a Terminal and run:
```sh
# Remove the build artifacts if they exist
rm -rf android/app/.cxx
```

#### `2. Make the project holy and sterile`
Now we need to slap gradlew till it's clean
```sh
cd android
./gradlew clean
cd ..
```

#### `3. Run the App`
Now connect your phone to your Mac and make sure that ADB has recognized it
> **Note**: If you haven't setup ADB, then install Homebrew first ([>> Install Homebrew Here <<](https://brew.sh/)), then run `brew install android-platform-tools` before continuing.

> **Note**: You also might need to enable Developer Options and then enable **USB Debugging** on your Android Phone.
```sh
adb devices
```
You should see your device listed as "device". If it says "unauthorized", check your phone for a prompt and authorize.

Now run the app
```sh
npx react-native run-android
```

If you encounter permission issues with gradlew, you may need to give it execute permissions:
```sh
chmod +x android/gradlew
```

If everything is set up correctly, you should see your app running in the Android Emulator or on your connected device.

## Running the iOS version of the App

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Things to note when running the app

The React Native Dev Tool would be your friend here:

- **On Terminal/CMD**: Press the <kbd>J</kbd> key to open up React Native Dev Tool

## Congratulations! 😂😂😂🗿🥀

nerd 🤓

### Now what?

- Study the codebase so you know better how to modify and add stuff to it.
- Ask the Core Developers for stuff if neeeded.

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.