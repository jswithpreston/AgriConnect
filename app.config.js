// Extends app.json. Secrets come from the environment (EAS secrets for builds), never from git.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...(config.android && config.android.config),
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY || '' },
    },
  },
});
