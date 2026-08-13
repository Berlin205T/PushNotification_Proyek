// @ts-check

import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
    //rules-rules rekomendasi dari ESLint
    eslint.configs.recommended,

    //rules-rules spesifik ke ts
    ...tseslint.configs.recommended,

    {
        ignores: ['dist/**', 'node_modules/**'],
    },

    //rules-rules settingan torang sendiri
    {
        rules: {
            //misal:
            //"@typescript-eslint/explicit-function-return-type": "off"
            "@typescript-eslint/no-unused-vars": 'warn'
        }
    },

    //anggap smua file .js di root folder itu CommonJS
    {
        files: ['*.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: {
                module: 'readonly',
                require: 'readonly',
                process: 'readonly',
                __dirname: 'readonly',
            }
        },
        rules: {
            "@typescript-eslint/no-var-requires": 'off'
        }
    }
)