const { merge } = require('webpack-merge');
const webpack = require('webpack');
const common = require('./webpack.common.js');
const path = require('path');

module.exports = merge(common, {
  mode: 'development',
  devtool: 'inline-source-map',
  plugins: [
    // Local dev has no API on localhost, so point at the staging API.
    new webpack.DefinePlugin({
      __API_BASE_URL__: JSON.stringify('https://staging.gumbs.me/api')
    })
  ],
  devServer: {
    static: {
      directory: path.join(__dirname, 'public')
    },
    port: 8080,
    open: true
  }
});
