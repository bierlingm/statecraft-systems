import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "PROJECT-api",
		compatibilityDate: "2026-11-16",
		entrypoint: "src/index.ts",
		observability: {
			enabled: true,
		},
		env: {
			SUBMISSIONS: bindings.kv(),
			ALLOWED_ORIGIN: bindings.text("https://PROJECT-DOMAIN"),
			NOTIFY_TO: bindings.text("orders@PROJECT-DOMAIN"),
			NOTIFY_FROM: bindings.text("Project Name <no-reply@PROJECT-DOMAIN>"),
			ADMIN_EMAIL: bindings.text("moritzbierling@hey.com"),
			PAGES_TARGET: bindings.text("PROJECT-website.pages.dev"),
			BUNDLE_URL: bindings.text("https://github.com/bierlingm/PROJECT-DOMAIN/releases/latest"),
			RESEND_API_KEY: bindings.secret(),
			ADMIN_TOKEN: bindings.secret(),
			SLACK_WEBHOOK: bindings.secret(),
		},
	},
});
