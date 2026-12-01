import type { Configuration } from 'webpack';
import MiniCssExtractPlugin from 'mini-css-extract-plugin';

import { rendererRules } from './webpack.rules';
import { plugins } from './webpack.plugins';

export const rendererConfig: Configuration = {
  module: {
    rules: [
      ...rendererRules,
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, 'css-loader'],
      },
    ],
  },
  // Forge's HTML plugin adds a stylesheet link before the renderer starts.
  // Keep CSS independent of runtime style injection and hot updates.
  plugins: [...plugins, new MiniCssExtractPlugin({ filename: '[name].css' })],
  resolve: {
    extensions: ['.js', '.ts', '.jsx', '.tsx', '.css'],
  },
};
