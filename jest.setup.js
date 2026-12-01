/* global jest */
// Gesture Handler's Jest mock asks Worklets for the UI runtime, which the web build used
// under Jest does not provide. Returning undefined keeps the rest of the mock working.
jest.mock('react-native-worklets', () => {
  const actual = jest.requireActual('react-native-worklets');
  return { ...actual, getUIRuntimeHolder: () => undefined };
});
// Skia needs a native module under Jest; the tests cover the game logic and a render smoke test,
// so a light stand-in is enough: components render as Views and path builders are chainable no-ops.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = jest.requireActual('react-native');
  const builder = () => {
    const b = {};
    for (const name of ['moveTo', 'lineTo', 'close']) {
      b[name] = () => b;
    }
    b.build = () => ({});
    return b;
  };
  return new Proxy(
    { Skia: { PathBuilder: { Make: builder } } },
    { get: (target, prop) => (prop in target ? target[prop] : View) }
  );
});
require('react-native-reanimated').setUpTests();
require('react-native-gesture-handler/jestSetup');
