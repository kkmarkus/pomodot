// configuração padrão do Expo; ignora a pasta gerada no build web
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([expoConfig, { ignores: ['dist/*', 'docs/*'] }]);
