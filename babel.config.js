module.exports = function (api) {
  api.cache(true);
  // babel-preset-expo is a direct dep of expo (not hoisted to project root in SDK 54)
  return {
    presets: [require('expo/node_modules/babel-preset-expo')],
  };
};