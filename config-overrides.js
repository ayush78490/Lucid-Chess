const webpack = require('webpack');

module.exports = function override(config) {
    const fallback = config.resolve.fallback || {};

    Object.assign(fallback, {
        "assert": require.resolve("assert/"),
        "crypto": require.resolve("crypto-browserify"),
        "stream": require.resolve("stream-browserify"),
        "buffer": require.resolve("buffer/"),
        "process": require.resolve("process/browser"),
        "process/browser": require.resolve("process/browser"),
        "http": false,
        "https": false,
        "zlib": false,
        "url": false,
        "fs": false,
        "path": false,
    });

    config.resolve.fallback = fallback;

    // Add alias for process
    config.resolve.alias = {
        ...config.resolve.alias,
        'process/browser.js': require.resolve('process/browser'),
        'process/browser': require.resolve('process/browser'),
        'process': require.resolve('process/browser'),
    };

    config.plugins = (config.plugins || []).concat([
        new webpack.ProvidePlugin({
            process: 'process/browser',
            Buffer: ['buffer', 'Buffer'],
        }),
    ]);

    // Ignore source map warnings
    config.ignoreWarnings = [/Failed to parse source map/];

    // Disable fullySpecified for better module resolution
    config.module.rules.push({
        test: /\.m?js$/,
        resolve: {
            fullySpecified: false,
        },
    });

    return config;
};


