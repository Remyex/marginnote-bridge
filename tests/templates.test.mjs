import assert from 'node:assert/strict';
import test from 'node:test';

import { loadTsModule } from './helpers.mjs';

const { default: Query } = loadTsModule('src/template/basic/query.ts');
const { default: Excerpt } = loadTsModule('src/template/basic/excerpt.ts');
const { default: Text } = loadTsModule('src/template/basic/text.ts');
const { default: NoteTemplate } = loadTsModule('src/template/note-template.ts');
const { default: TocTemplate, TocItemSummary } = loadTsModule('src/template/toc-template.ts');
const { RenderError } = loadTsModule('src/template/template.ts');
const { loadSettings } = loadTsModule('src/settings.ts');

const makeMockPlugin = async () => {
	const ctx = { loadData: async () => null };
	await loadSettings.call(ctx);
	return {
		settings: ctx.settings,
		app: {
			vault: {
				getConfig: (key) => (key === 'useTab' ? true : 4),
			},
			workspace: {
				getActiveViewOfType: () => null,
			},
			fileManager: {
				generateMarkdownLink: (file, _sourcePath, subpath) =>
					`[[${file.path}${subpath ?? ''}]]`,
			},
		},
	};
};

test('Query stays immutable and omits missing selected fields', () => {
	const base = new Query({
		Page: [3, 3],
		DocMd5: 'abc123',
		DocTitle: 'Paper A',
		FilePath: undefined,
	});
	const pageOnly = base.Page;
	const encodedDoc = base.DocTitle.Encode;
	const missingField = base.FilePath;

	assert.equal(pageOnly.toString(), 'page=3,3');
	assert.equal(encodedDoc.toString(), 'doc-title=Paper%20A');
	assert.equal(missingField.toString(), '');
	assert.equal(base.toString(), 'page=3,3&doc-md5=abc123&doc-title=Paper A');

	const special = new Query({
		Page: [],
		DocMd5: 'id1',
		DocTitle: "A & B (1)!'*",
		FilePath: '/dir/sub file.pdf',
	});
	assert.equal(
		special.Encode.toString(),
		'doc-md5=id1&doc-title=A%20%26%20B%20%281%29%21%27%2A&file-path=%2Fdir%2Fsub%20file.pdf',
	);
	assert.equal(base.Encode.toString(), 'page=3,3&doc-md5=abc123&doc-title=Paper%20A');
});

test('Excerpt keeps existing text when excerptPic is missing', () => {
	const ex = new Excerpt(false, new Text('Important quote', false), '%% Missing image %%', true);
	assert.equal(ex.toString(), 'Important quote');
	assert.equal(ex.PicFirst.toString(), 'Important quote');
	assert.equal(ex.Pic, '%% Missing image %%');
});

test('NoteTemplate isolates Comments context and populates MergedNotes', async () => {
	const plugin = await makeMockPlugin();
	const cfg = plugin.settings.templates.note.cfgs.get('default');
	cfg.templates.body =
		'S:{{hasSource}}|ID:{{ShortNoteId}}|M:{{#MergedNotes}}[{{NoteId}}|{{ShortNoteId}}|{{sameDoc}}|{{samePage}}|{{Page}}|{{Link.Url}}]{{/MergedNotes}}|C:{{> Comments}}';
	cfg.templates.comment = '[own:{{Text}}|ref:{{RefLink.Url}}|isLink:{{isLink}}|leak:{{Link.Url}}]';
	cfg.templates.cmt_linked = '[merged:{{NoteId}}|{{ShortNoteId}}|S:{{hasSource}}|{{Excerpt}}|{{Link.Url}}]';

	const tpl = new NoteTemplate(plugin);
	const body = {
		type: 'note',
		sendTime: Date.now(),
		last: null,
		bookMap: {
			doc1: { docMd5: 'doc1', docTitle: 'Book One', pathFile: 'b1.pdf' },
			doc2: { docMd5: 'doc2', docTitle: 'Book Two', pathFile: 'b2.pdf' },
		},
		mediaMap: {},
		linkedNotes: {
			'm-1': {
				noteId: 'm-1',
				originNoteId: 'm-1-orig',
				docMd5: 'doc1',
				startPage: 5,
				endPage: 5,
				excerptText: '',
				comments: [],
				linkedNotes: [],
				childNotes: [],
				summaryLinks: [],
				colorIndex: 0,
				fillIndex: 0,
				mindmapPosition: {},
				summary: 0,
			},
			'm-2': {
				noteId: 'm-2',
				docMd5: 'doc2',
				startPage: 9,
				endPage: 9,
				excerptText: 'Second excerpt',
				comments: [],
				linkedNotes: [],
				childNotes: [],
				summaryLinks: [],
				colorIndex: 0,
				fillIndex: 0,
				mindmapPosition: {},
				summary: 0,
			},
		},
		data: {
			noteId: 'parent-1',
			docMd5: 'doc1',
			startPage: 5,
			endPage: 5,
			excerptText: 'Main excerpt',
			textHighlight: {},
			excerptPic: {},
			comments: [
				{ type: 'TextNote', text: 'Literal {{Title}} $$x$&' },
				{ type: 'TextNote', text: 'obsidian://open?vault=V' },
				{ type: 'TextNote', text: 'marginnote4app://note/target-1' },
				{ type: 'LinkNote', noteid: 'm-1', q_htext: 'Fallback q_htext' },
				{ type: 'LinkNote', noteid: 'm-2', q_htext: 'Ignored q_htext' },
				{ type: 'FutureUnknownType', foo: 1 },
			],
			linkedNotes: [],
			childNotes: [],
			summaryLinks: [],
			colorIndex: 0,
			fillIndex: 0,
			mindmapPosition: {},
			summary: 0,
		},
	};

	const origWarn = console.warn;
	const warns = [];
	console.warn = (...args) => warns.push(args);
	let rendered;
	try {
		rendered = tpl.prerender(body, 'default');
	} finally {
		console.warn = origWarn;
	}

	assert.equal(warns.length, 1);
	assert.match(
		rendered,
		/^S:true\|ID:1\|M:\[m-1\|1\|true\|true\|5\|marginnote4app:\/\/note\/m-1\]\[m-2\|2\|false\|false\|9\|marginnote4app:\/\/note\/m-2\]\|/,
	);
	assert.ok(rendered.includes('[own:Literal {{Title}} $$x$&|ref:|isLink:false|leak:]'));
	assert.ok(rendered.includes('[own:obsidian://open?vault=V|ref:|isLink:false|leak:]'));
	assert.ok(
		rendered.includes('[own:|ref:marginnote4app://note/target-1|isLink:true|leak:]'),
	);
	assert.ok(
		rendered.includes('[merged:m-1|1|S:true|Fallback q_htext|marginnote4app://note/m-1]'),
	);
	assert.ok(
		rendered.includes('[merged:m-2|2|S:true|Second excerpt|marginnote4app://note/m-2]'),
	);
});

test('TocItemSummary skips whitespace-only fields in Summary fallback', async () => {
	const fromExcerpt = new TocItemSummary('   ', '  Line 1\n\nLine 2  ', 'Comment');
	assert.equal(fromExcerpt.toString(), 'Line 1 Line 2');

	const fromComment = new TocItemSummary('\n', '   ', 'First\n\nSecond');
	assert.equal(fromComment.toString(), 'First; Second');

	const plugin = await makeMockPlugin();
	const cfg = plugin.settings.templates.toc.cfgs.get('default');
	cfg.templates.item = '[{{NoteId}}|{{ShortNoteId}}|{{Page}}|{{Summary}}]';
	const toc = new TocTemplate(plugin);
	const out = toc.prerender(
		{
			type: 'toc',
			sendTime: Date.now(),
			last: null,
			bookMap: {},
			data: {
				noteId: 'D7EA2870-A985-4320-8022-7D75A9C6B2E6',
				noteTitle: '  ',
				startPage: 4,
				endPage: 4,
				notesText: 'Fallback note',
				childNotes: [],
			},
		},
		'default',
	);
	assert.equal(out, '[D7EA2870-A985-4320-8022-7D75A9C6B2E6|7D75A9C6B2E6|4|Fallback note]');
});

test('RenderError handles undefined and circular values safely', () => {
	const circular = {};
	circular.self = circular;

	assert.doesNotThrow(() => new RenderError(undefined, 'default', 'note'));
	const errCircular = new RenderError(circular, 'default', 'note');
	assert.equal(errCircular.message, '[object Object]');
	const errObj = new RenderError(new Error('boom'), 'custom', 'toc');
	assert.equal(errObj.message, 'Error: boom');
});
