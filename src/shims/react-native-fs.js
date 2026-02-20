/**
 * react-native-fs shim for Expo Go compatibility.
 *
 * @tensorflow/tfjs-react-native imports react-native-fs inside
 * bundle_resource_io.js (for loading TF.js models from bundled assets).
 * We don't use that feature — we load from the internet — so we shim
 * the module with stubs. This lets us safely import tfjs-react-native
 * to get its critical HTTP fetch setup without crashing the bundler.
 */

module.exports = {
  DocumentDirectoryPath: '',
  ExternalDirectoryPath: '',
  ExternalStorageDirectoryPath: '',
  TemporaryDirectoryPath: '',
  LibraryDirectoryPath: '',
  CachesDirectoryPath: '',
  MainBundlePath: '',
  readFile: () => Promise.reject(new Error('react-native-fs shim: readFile not available')),
  writeFile: () => Promise.reject(new Error('react-native-fs shim: writeFile not available')),
  exists: () => Promise.resolve(false),
  stat: () => Promise.reject(new Error('react-native-fs shim: stat not available')),
  unlink: () => Promise.reject(new Error('react-native-fs shim: unlink not available')),
  mkdir: () => Promise.reject(new Error('react-native-fs shim: mkdir not available')),
  readdir: () => Promise.reject(new Error('react-native-fs shim: readdir not available')),
  downloadFile: () => ({ promise: Promise.reject(new Error('shim')) }),
  stopDownload: () => {},
};
