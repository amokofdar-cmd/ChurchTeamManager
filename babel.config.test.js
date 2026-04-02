// Babel config for Jest — excludes Reanimated plugin which requires native modules
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
