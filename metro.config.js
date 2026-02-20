// metro.config.js
// Custom Metro config:
//   1. Adds TF.js model file extensions (.bin, .tflite, .txt)
//   2. Shims 'react-native-fs' so @tensorflow/tfjs-react-native can be
//      imported in Expo Go without crashing the bundler.

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// --- Asset extensions for TF.js ---
config.resolver.assetExts = [
  ...config.resolver.assetExts,
  'bin',
  'tflite',
  'txt',
  'mp3',
  'wav',
];

// --- Shim react-native-fs so tfjs-react-native can be safely imported ---
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'react-native-fs': path.resolve(__dirname, 'src/shims/react-native-fs.js'),
};

module.exports = config;
