import isentinel from "@isentinel/eslint-config";

export default isentinel(
	{
		jsdoc: false,
		rules: {
			"curly": ["error", "multi-line", "consistent"],
			// Off while in the prototyping phase... I may turn this back on later
			"max-lines-per-function": "off",
			// Off due to clarity
			"no-else-return": "off",
			"unicorn/filename-case": ["error", { case: "camelCase", ignore: ["README.md"] }],
		},
	},
	{
		files: ["**/tsconfig.json"],
		rules: {
			"jsonc/sort-keys": "off",
		},
	},
);
