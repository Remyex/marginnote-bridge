import assert from 'node:assert/strict';
import test from 'node:test';

import { loadMainBundle, loadTsModule } from './helpers.mjs';

const {
	DEFAULT_SETTINGS,
	DEFAULT_TPL_NAME,
	loadSettings,
	saveSettings,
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

test('saveSettings persists all sections cleanly across JSON round-trip without mutating templates', async () => {
	let persistedJson = null;
	let saveCalls = 0;
	const pluginCtx = {
		loadData: async () => (persistedJson ? JSON.parse(persistedJson) : null),
		saveData: async (data) => {
			saveCalls++;
			await new Promise((resolve) => setTimeout(resolve, 5));
			persistedJson = JSON.stringify(data, null, 2);
		},
	};

	await loadSettings.call(pluginCtx);
	pluginCtx.settings.defaultDateFormat = 'YYYY-MM-DD HH:mm';
	pluginCtx.settings.templates.note.cfgs.get(DEFAULT_TPL_NAME).templates.body =
		'CUSTOM BODY {{Excerpt}}';
	pluginCtx.settings.templates.note.cfgs.set('Academic', {
		templates: {
			body: '## {{Title}}\n{{Excerpt}}',
			comment: '> {{Text}}',
			cmt_linked: '> {{Link}}',
		},
		pin: false,
		cmd: true,
	});
	pluginCtx.settings.templates.toc.cfgs.get(DEFAULT_TPL_NAME).indentChar = '  ';
	pluginCtx.settings.videoMap.set('vid123', {
		srcName: 'lecture.mp4',
		mapTo: 'videos/lecture.mp4',
	});

	// Concurrent saves should serialize cleanly and never pollute templates keys
	await Promise.all([saveSettings.call(pluginCtx), saveSettings.call(pluginCtx)]);
	assert.ok(saveCalls >= 1);
	assert.deepEqual(Object.keys(pluginCtx.settings.templates).sort(), ['note', 'toc']);
	assert.ok(persistedJson);

	// Reload into a fresh plugin instance (simulating Obsidian restart)
	const reloadedCtx = {
		loadData: async () => JSON.parse(persistedJson),
	};
	await loadSettings.call(reloadedCtx);

	assert.equal(reloadedCtx.settings.defaultDateFormat, 'YYYY-MM-DD HH:mm');
	assert.equal(
		reloadedCtx.settings.templates.note.cfgs.get(DEFAULT_TPL_NAME).templates.body,
		'CUSTOM BODY {{Excerpt}}',
	);
	assert.equal(
		reloadedCtx.settings.templates.note.cfgs.get('Academic').templates.body,
		'## {{Title}}\n{{Excerpt}}',
	);
	assert.equal(reloadedCtx.settings.templates.note.cfgs.get('Academic').pin, false);
	assert.equal(
		reloadedCtx.settings.templates.toc.cfgs.get(DEFAULT_TPL_NAME).indentChar,
		'  ',
	);
	assert.deepEqual(reloadedCtx.settings.videoMap.get('vid123'), {
		srcName: 'lecture.mp4',
		mapTo: 'videos/lecture.mp4',
	});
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
	let storedJson = null;
	instance.loadData = async () => (storedJson ? JSON.parse(storedJson) : null);
	instance.saveData = async (data) => {
		storedJson = JSON.stringify(data, null, 2);
	};
	instance.removeCommand = () => {};

	await instance.onload();
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert.ok(instance.settings);
	assert.ok((obsidianStub.commands?.length ?? 0) >= 1);

	instance.settings.defaultDateFormat = 'YYYY/MM/DD';
	await instance.saveSettings();
	instance.syncTemplateCommands();
	assert.ok(storedJson);
	assert.equal(JSON.parse(storedJson).defaultDateFormat, 'YYYY/MM/DD');
});
