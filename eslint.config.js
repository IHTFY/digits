import js from '@eslint/js';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import { configs as sonarjsConfigs } from 'eslint-plugin-sonarjs';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';

const gitignorePath = fileURLToPath(new URL('./.gitignore', import.meta.url));

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	...ts.configs.strictTypeChecked,
	...svelte.configs.recommended,
	sonarjsConfigs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: {
				projectService: {
					allowDefaultProject: ['src/service-worker/*.js'],
					defaultProject: 'jsconfig.json'
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.svelte']
			}
		},
		rules: {
			'@typescript-eslint/switch-exhaustiveness-check': [
				'error',
				{ allowDefaultCaseForExhaustiveSwitch: false, requireDefaultForNonUnion: true }
			],
			'@typescript-eslint/consistent-type-assertions': [
				'error',
				{ assertionStyle: 'as', objectLiteralTypeAssertions: 'never' }
			],
			complexity: ['error', 6],
			'max-depth': ['error', 2],
			'no-nested-ternary': 'error',
			'sonarjs/cognitive-complexity': ['error', 6]
		}
	},
	{
		// Type-aware rules for JS Svelte components. TypeScript reads .svelte as TS, so JSDoc
		// types there are ignored and `$store` values are untyped; expect `any` from both.
		// ban-ts-comment only inspects comments before the first program node,
		// so no-warning-comments blocks @ts-nocheck inside Svelte <script> blocks.
		files: ['**/*.svelte'],
		languageOptions: {
			parserOptions: {
				parser: ts.parser
			}
		},
		rules: {
			'no-warning-comments': ['error', { terms: ['@ts-nocheck'], location: 'anywhere' }]
		}
	},
	{
		// A test reads what it just built: `!` on a missing element fails on the next line anyway.
		files: ['tests/**/*.js'],
		rules: {
			'@typescript-eslint/no-non-null-assertion': 'off'
		}
	},
	{
		// SonarJS does not see Svelte template `bind:this={arr[index]}` populating arrays.
		files: ['src/routes/puzzle.svelte'],
		rules: {
			'sonarjs/no-empty-collection': 'off'
		}
	},
	{
		// SonarJS does not see Svelte `bind:this` assigning these elements before handlers,
		// effects, and onMount read them.
		files: [
			'src/routes/+page.svelte',
			'src/routes/instructions.svelte',
			'src/routes/results.svelte'
		],
		rules: {
			'sonarjs/null-dereference': 'off'
		}
	},
	// Existing checkJs exceptions, tracked in #64; clear per file.
	{
		files: [
			'scripts/generate-icons.mjs',
			'src/service-worker/index.js',
			'tests/browser/crossTab.spec.js',
			'tests/browser/launch.spec.js',
			'tests/browser/resultsAd.spec.js',
			'tests/savedGame.test.js'
		],
		rules: {
			'@typescript-eslint/ban-ts-comment': [
				'error',
				{ 'ts-nocheck': 'allow-with-description', minimumDescriptionLength: 10 }
			]
		}
	},
	// Existing strict-lint exceptions, tracked in #64; clear per file.
	{
		files: ['scripts/generate-icons.mjs'],
		rules: {
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/lib/RollingNumber.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-return': 'off'
		}
	},
	{
		files: ['src/lib/ads.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off'
		}
	},
	{
		files: ['src/lib/dayStorage.js'],
		rules: {
			complexity: 'off'
		}
	},
	{
		files: ['src/lib/game.js'],
		rules: {
			complexity: 'off',
			'sonarjs/no-inverted-boolean-check': 'off'
		}
	},
	{
		files: ['src/lib/getPuzzle.js'],
		rules: {
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/lib/logic.js'],
		rules: {
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/lib/savedGame.js'],
		rules: {
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/routes/+page.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-plus-operands': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/adSlot.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-misused-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/restrict-plus-operands': 'off'
		}
	},
	{
		files: ['src/routes/board.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/no-unused-expressions': 'off',
			'@typescript-eslint/restrict-plus-operands': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/instructions.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/operations.svelte'],
		rules: {
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off'
		}
	},
	{
		files: ['src/routes/playAd.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/puzzle.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unused-expressions': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/routes/puzzleTab.svelte'],
		rules: {
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/results.svelte'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-plus-operands': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/routes/updatePrompt.svelte'],
		rules: {
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off'
		}
	},
	{
		files: ['src/service-worker/index.js'],
		rules: {
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			complexity: 'off',
			'sonarjs/cognitive-complexity': 'off',
			'sonarjs/post-message': 'off'
		}
	},
	{
		files: ['tests/ads.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/require-await': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['tests/browser/activePuzzle.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off'
		}
	},
	{
		files: ['tests/browser/contrast.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off'
		}
	},
	{
		files: ['tests/browser/crossTab.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/unbound-method': 'off'
		}
	},
	{
		files: ['tests/browser/damagedSave.spec.js'],
		rules: {
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off'
		}
	},
	{
		files: ['tests/browser/dateKeys.spec.js'],
		rules: {
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off'
		}
	},
	{
		files: ['tests/browser/dayStorage.spec.js'],
		rules: {
			'sonarjs/no-alphabetical-sort': 'off'
		}
	},
	{
		files: ['tests/browser/game.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off',
			'sonarjs/prefer-regexp-exec': 'off'
		}
	},
	{
		files: ['tests/browser/launch.spec.js'],
		rules: {
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/unbound-method': 'off',
			complexity: 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['tests/browser/playAd.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off'
		}
	},
	{
		files: ['tests/browser/resultsAd.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off',
			'sonarjs/arguments-order': 'off',
			'sonarjs/no-fixed-wait-in-tests': 'off'
		}
	},
	{
		files: ['tests/browser/theme.spec.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off'
		}
	},
	{
		files: ['tests/dailyGeneration.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off'
		}
	},
	{
		files: ['tests/dateSeed.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off'
		}
	},
	{
		files: ['tests/dayStorage.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'sonarjs/no-alphabetical-sort': 'off',
			'sonarjs/void-use': 'off'
		}
	},
	{
		files: ['tests/game.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off'
		}
	},
	{
		files: ['tests/puzzleQuality.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['tests/savedGame.test.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off'
		}
	}
);
