import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "fruitfulbeginnings-forms",
		compatibilityDate: "2026-11-16",
		entrypoint: "src/index.js",
		observability: {
			enabled: true,
			logs: {
				enabled: true,
				headSamplingRate: 1,
			},
			traces: {
				enabled: true,
				headSamplingRate: 1,
			},
		},
		triggers: [
			triggers.fetch({
				pattern: "statecraft.systems/api/fruitfulbeginnings/*",
				zone: "statecraft.systems",
			}),
		],
		env: {
			NOTIFY_FROM: bindings.text("rooms@statecraft.systems"),
			// Add Laura's custom domain(s) here when live (comma-separated):
			// ALLOWED_ORIGINS: bindings.text("https://fruitfulbeginningschildcare.com,https://www.fruitfulbeginningschildcare.com"),
			LAURA_EMAIL: bindings.secret(),
			SUBMISSIONS: bindings.kv({
				id: "736d56f0e65d43e093186f1ce6ce8457",
			}),
			EMAIL: bindings.sendEmail({
				allowedSenderAddresses: [
					"rooms@statecraft.systems",
				],
			}),
		},
	},
});
