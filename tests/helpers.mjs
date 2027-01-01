import esbuild from 'esbuild';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(import.meta.dirname, '..');

export const createObsidianStub = () => {
	class BaseStub {}
	class TFileStub {
		constructor(filePath = '') {
			this.path = filePath;
			this.stat = { size: 0 };
		}
	}
	class MarkdownViewStub {
		constructor(file = null) {
			this.file = file;
		}
	}
	class PluginStub {
		constructor(app = {}, manifest = {}) {
			this.app = app;
			this.manifest = manifest;
			this.commands = [];
		}
		async loadData() {
			return null;
		}
		async saveData() {}
		addCommand(cmd) {
			this.commands.push(cmd);
			return cmd;
		}
		addSettingTab() {}
		registerEvent() {}
		registerDomEvent() {}
		registerObsidianProtocolHandler() {}
	}
	return {
		App: BaseStub,
		ButtonComponent: BaseStub,
		Events: class EventsStub {
			on() {}
			off() {}
			trigger() {}
		},
		FuzzySuggestModal: BaseStub,
		MarkdownView: MarkdownViewStub,
		Menu: BaseStub,
		Modal: BaseStub,
		Notice: class NoticeStub {
			constructor(message) {
				this.message = message;
			}
		},
		Platform: { isMobileApp: false, isDesktopApp: true },
		Plugin: PluginStub,
		PluginSettingTab: BaseStub,
		Setting: BaseStub,
		TFile: TFileStub,
		addIcon: () => {},
		htmlToMarkdown: (html) => String(html ?? ''),
		moment: (val) => ({
			isValid: () => val !== undefined && val !== '' && !Number.isNaN(new Date(val).getTime()),
			format: (fmt) => `${fmt}:${new Date(val).toISOString()}`,
		}),
		setIcon: () => {},
		setTooltip: () => {},
	};
};

export const installWindowStub = () => {
	const stub = createObsidianStub();
	globalThis.window ??= {};
	globalThis.window.moment ??= stub.moment;
	globalThis.document ??= {
		addEventListener: () => {},
		removeEventListener: () => {},
	};
	globalThis.activeDocument = globalThis.document;
	if (typeof globalThis.navigator === 'undefined') {
		Object.defineProperty(globalThis, 'navigator', {
			value: { clipboard: { readText: async () => '' } },
			configurable: true,
		});
	}
};

export const loadTsModule = (relPath) => {
	installWindowStub();
	const obsidianStub = createObsidianStub();
	const absPath = path.resolve(rootDir, relPath);
	const result = esbuild.buildSync({
		entryPoints: [absPath],
		bundle: true,
		write: false,
		format: 'cjs',
		platform: 'node',
		target: 'es2021',
		external: ['obsidian', 'electron'],
	});
	const code = result.outputFiles[0].text;
	const customRequire = (id) => {
		if (id === 'obsidian') return obsidianStub;
		if (id === 'electron') return { clipboard: undefined };
		return require(id);
	};
	const mod = { exports: {} };
	const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', code);
	fn(customRequire, mod, mod.exports, absPath, path.dirname(absPath));
	return mod.exports;
};

export const loadMainBundle = () => {
	installWindowStub();
	const obsidianStub = createObsidianStub();
	const mainPath = path.resolve(rootDir, 'main.js');
	const code = fs.readFileSync(mainPath, 'utf8');
	const customRequire = (id) => {
		if (id === 'obsidian') return obsidianStub;
		if (id === 'electron') return { clipboard: undefined };
		return require(id);
	};
	const mod = { exports: {} };
	const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', code);
	fn(customRequire, mod, mod.exports, mainPath, rootDir);
	return { exports: mod.exports, obsidianStub };
};
