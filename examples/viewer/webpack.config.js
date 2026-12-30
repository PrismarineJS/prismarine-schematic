const webpack = require('webpack')
const path = require('path')
const CopyPlugin = require('copy-webpack-plugin')
const { pc: dataPaths } = require('minecraft-data/minecraft-data/data/dataPaths.json')

const buffer = require.resolve('buffer/')
const viewerRoot = path.dirname(require.resolve('prismarine-viewer/package.json'))
const viewerPublic = path.join(viewerRoot, 'public')
const viewerLib = path.join(viewerRoot, 'viewer', 'lib')
const version = '1.16.4'
const exampleData = new Set(Object.entries(dataPaths[version]).map(([name, directory]) => './minecraft-data/data/' + directory + '/' + name + '.json'))

const config = {
  mode: 'development',
  entry: path.resolve(__dirname, './index.js'),
  output: {
    path: path.resolve(__dirname, './public'),
    filename: './index.js'
  },
  resolve: {
    alias: { buffer$: buffer },
    fallback: {
      // The example renders blocks only, so node-canvas nameplates are unused.
      canvas: false,
      zlib: require.resolve('browserify-zlib'),
      stream: require.resolve('stream-browserify'),
      events: require.resolve('events/'),
      assert: require.resolve('assert/')
    }
  },
  // The example only loads one Java version. Keep shared metadata and its
  // versioned data files without bundling every Java and Bedrock dataset.
  externals: [
    ({ request }, callback) => {
      if (/^\.\/minecraft-data\/data\/(pc|bedrock)\/(?!common\/).*\.json$/.test(request) && !exampleData.has(request)) {
        return callback(null, 'var undefined')
      }
      callback()
    }
  ],
  plugins: [
    new webpack.DefinePlugin({ EXAMPLE_VERSION: JSON.stringify(version) }),
    // fix "process is not defined" error:
    new webpack.ProvidePlugin({
      process: 'process/browser',
      Buffer: [buffer, 'Buffer']
    }),
    new webpack.NormalModuleReplacementPlugin(/^\.{1,2}\/utils(?:\.electron\.js)?$/, resource => {
      if (resource.context === viewerLib || resource.context.startsWith(viewerLib + path.sep)) {
        resource.request = path.join(viewerLib, 'utils.web.js')
      }
    }),
    new CopyPlugin({
      patterns: [
        { from: path.join(viewerPublic, 'blocksStates', version + '.json'), to: 'blocksStates/' },
        { from: path.join(viewerPublic, 'textures', version + '.png'), to: 'textures/' },
        { from: path.join(viewerPublic, 'worker.js'), to: 'worker.js' },
        { from: '../../test/schematics/viking-house1.schematic', to: 'schematics/' }
      ]
    })
  ],

  devServer: {
    contentBase: path.resolve(__dirname, './public'),
    compress: true,
    inline: true,
    // open: true,
    hot: true,
    watchOptions: {
      ignored: /node_modules/
    }
  },
  devtool: false
}

module.exports = config
