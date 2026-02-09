<<<<<<< HEAD
# Snoring-Tracker
A React Native Expo application designed to monitor and analyze snoring patterns during sleep. 
=======
# Snoring Tracker

A React Native Expo application designed to monitor and analyze snoring patterns during sleep. The app features real-time sound analysis, authentication, and detailed analytics.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or newer)
- npm or yarn
- Expo Go app on your mobile device (to run via QR code)

### Installation
1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd SnoringTracker
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the project:**
   ```bash
   npx expo start
   ```
4. **Run on device:**
   Scan the QR code displayed in the terminal using the Expo Go app.

---

## 🏗️ Architecture Decisions

### Technology Stack
- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) for cross-platform compatibility and rapid development.
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) for lightweight and performant global state (Auth, Session).
- **Navigation**: [React Navigation](https://reactnavigation.org/) (Tabs + Stack) for a standard mobile UX.
- **Database/Storage**: 
    - [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) for user data, sessions, and events (Mock Backend).
    - [Expo FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/) for temporary audio storage.
- **UI/Styling**: Vanilla React Native `StyleSheet` with a centralized `theme.ts` for consistent colors (Glassmorphism inspired) and spacing.
- **Analytics**: [react-native-chart-kit](https://github.com/indriasari/react-native-chart-kit) for trend visualization.

---

## 👂 Detection Approach

The app uses a **Background Sampling Strategy** to optimize battery life:
1. **Sampling Loop**: Every 10 minutes (configurable), the app wakes up and records a 5-second audio clip.
2. **Analysis**: The clip is passed to the `SnoringDetector` service.
3. **Classification**: 
   - Sounds are classified as **Snoring**, **Talking**, or **Noise**.
   - If snoring is detected, an "Event" is created and linked to the active sleep session.
4. **Infrastructure**: The system is built with a **WAV/PCM** pipeline (16kHz Mono), making it compatible with advanced TensorFlow Lite models.

---

## ⚖️ Tradeoffs & Limitations

### Tradeoffs
- **Sampling vs. Continuous Recording**: We chose background sampling to ensure the app doesn't drain the battery overnight. While this might miss individual snores, it accurately captures the overall *pattern* and *severity* of the session.
- **Local Storage**: Data is stored locally using `AsyncStorage`. This ensures privacy and offline functionality but lacks cloud sync (implemented as an MVP/Prototype decision).

### Limitations
- **Background Persistence**: On some mobile OS versions, background tasks may be throttled. The app uses `expo-task-manager` and `expo-background-fetch` to mitigate this.
- **Simulated ML**: Currently, the classification logic uses a high-fidelity simulator to remain compatible with Expo Go. Transitioning to a real TFLite model requires a Development Build.

---

## 🔮 What's Next?

1. **Real ML Integration**: Swap the current simulated detector for a trained TensorFlow Lite model (`.tflite`) once deployed as a standalone app.
2. **Cloud Backend**: Migrate from `AsyncStorage` to a real API (e.g., Node.js/Firebase) for cross-device synchronization and secure data backup.
3. **Smart Alarm**: Integrate an alarm that wakes the user during light sleep cycles based on movement/sound patterns.
4. **Enhanced Insights**: Use OpenAI or similar LLMs to provide personalized sleep hygiene tips based on detected snoring trends.
>>>>>>> 05122f4 (first commit)
