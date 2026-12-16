// configuração padrão do Expo; ignora a pasta gerada no build web
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'docs/*'] },
  {
    // O backend (dados, regras, serviços) não conhece a interface: nada de frontend nem de React.
    files: ['backend/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/frontend', '**/frontend/**'], message: 'O backend não pode importar do frontend.' },
            { group: ['react', 'react/*'], message: 'O backend não usa React; hooks e componentes ficam no frontend.' },
          ],
        },
      ],
    },
  },
]);
