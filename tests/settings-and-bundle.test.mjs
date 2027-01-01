import assert from 'node:assert/strict';
import test from 'node:test';

import { loadMainBundle, loadTsModule } from './helpers.mjs';

const {
	DEFAULT_SETTINGS,
	DEFAULT_TPL_NAME,
	loadSettings,
} = loadTsModule('src/settings.ts');
const { default: Text } = loadTsModule('src/template/basic/text.ts');

test('loadSettings never mutates DEFAULT_SETTINGS and recovers missing sections', async () => {
	const freshCtx = { loadData: async () => null };
	await loadSettings.call(freshCtx);
	freshCtx.settings.defaultDateFormat = 'YYYY-MM-DD';
	freshCtx.settings.templates.note.cfgs.get(DEFAULT_TPL_NAME).templates.body = 'CHANGED';

	assert.equal(DEFAULT_SETTINGS.defaultDateFormat, 'YY-MM-DD HH:mm');
	assert.notEqual(
		DEFAULT_SETTINGS.templates.note.cfgs.get(DEFAULT_TPL_NAME).templates.body,
		'CHANGED',
	);

	const recoveredCtx = {
		loadData: async () => ({
			defaultDateFormat: null,
			templates: { note: { cfgs: { custom: { templates: { body: 'Hi' } } } } },
			videoMap: null,
		}),
	};
	await loadSettings.call(recoveredCtx);
	const recovered = recoveredCtx.settings;
	assert.equal(recovered.defaultDateFormat, 'YY-MM-DD HH:mm');
	assert.ok(recovered.templates.note.cfgs.has('custom'));
	assert.equal(
		recovered.templates.note.cfgs.get('custom').templates.comment,
		DEFAULT_SETTINGS.templates.note.cfgs.get(DEFAULT_TPL_NAME).templates.comment,
	);
	assert.ok(recovered.templates.toc.cfgs.has(DEFAULT_TPL_NAME));
	assert.ok(recovered.videoMap instanceof Map);
});

test('Text.Plain disables 80-character wrapping', () => {
	const longParagraph = 'word '.repeat(30).trim();
	const text = new Text(`<p>${longParagraph}</p>`, true);
	assert.equal(text.Plain.toString(), longParagraph);
	assert.equal(text.Plain.toString().includes('\n'), false);
});

test('production main.js bundle loads and initializes plugin cleanly', async () => {
	const { exports: MainExport, obsidianStub } = loadMainBundle();
	const PluginClass = MainExport?.default ?? MainExport;
	assert.equal(typeof PluginClass, 'function');

	const instance = new PluginClass(
		{
			workspace: {
				onLayoutReady: (cb) => cb(),
				on: () => ({}),
			},
			vault: {
				getConfig: () => true,
			},
			metadataCache: {},
		},
		{ id: 'marginnote-bridge', name: 'MarginNote Bridge', version: '1.0.0' },
	);
	instance.registerEvent = () => {};
	instance.registerDomEvent = () => {};
	instance.registerObsidianProtocolHandler = () => {};
	instance.addSettingTab = () => {};
	instance.addCommand = (cmd) => {
		obsidianStub.commands ??= [];
		obsidianStub.commands.push(cmd);
		return cmd;
	};
	instance.loadData = async () => null;
	instance.saveData = async () => {};

	await instance.onload();
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert.ok(instance.settings);
	assert.ok((obsidianStub.commands?.length ?? 0) >= 1);
});
