import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
  keymap,
} from '@codemirror/view';
import {
  EditorState,
  RangeSetBuilder,
  StateEffect,
  StateField,
  type Extension,
} from '@codemirror/state';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentLess,
  indentMore,
} from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  type Completion,
  type CompletionContext,
} from '@codemirror/autocomplete';
import { extractHeadings, type NoteDocument } from '../../data/notesVault';

export type NoteEditorViewMode = 'live' | 'source' | 'reading';

export interface ObsidianEditorCallbacks {
  getVaultNotes: () => NoteDocument[];
  getAllTags: () => string[];
  onCreateAndLinkNote: (title: string) => void;
  onOpenWikilink: (
    targetTitle: string,
    heading?: string,
    opts?: { split?: boolean }
  ) => void;
  onHoverWikilink: (
    targetTitle: string,
    heading: string | undefined,
    rect: DOMRect
  ) => void;
  onLeaveWikilink: () => void;
  onToggleModeShortcut: () => void;
}

export const flashHighlightEffect = StateEffect.define<{
  from: number;
  to: number;
} | null>();

export const flashHighlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(value, tr) {
    let next = value.map(tr.changes);
    for (const eff of tr.effects) {
      if (eff.is(flashHighlightEffect)) {
        if (!eff.value) {
          next = Decoration.none;
        } else {
          const docLen = tr.state.doc.length;
          const from = Math.max(0, Math.min(eff.value.from, docLen));
          const to = Math.max(from, Math.min(eff.value.to, docLen));
          if (to > from) {
            next = Decoration.set([
              Decoration.mark({ class: 'cm-obs-provenance-flash' }).range(
                from,
                to
              ),
            ]);
          } else {
            const line = tr.state.doc.lineAt(from);
            next = Decoration.set([
              Decoration.line({ class: 'cm-obs-provenance-line' }).range(
                line.from
              ),
            ]);
          }
        }
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

class CheckboxWidget extends WidgetType {
  constructor(
    readonly checked: boolean,
    readonly bracketFrom: number
  ) {
    super();
  }

  eq(other: CheckboxWidget): boolean {
    return (
      other.checked === this.checked && other.bracketFrom === this.bracketFrom
    );
  }

  toDOM(view: EditorView): HTMLElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cm-obs-checkbox ${this.checked ? 'is-checked' : ''}`;
    btn.setAttribute('aria-label', this.checked ? '取消完成任务' : '完成任务');
    btn.innerHTML = this.checked
      ? '<svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2L5 8.7L9.5 3.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '';
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const nextChar = this.checked ? ' ' : 'x';
      view.dispatch({
        changes: {
          from: this.bracketFrom + 1,
          to: this.bracketFrom + 2,
          insert: nextChar,
        },
      });
    });
    return btn;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

class BulletWidget extends WidgetType {
  eq(): boolean {
    return true;
  }
  toDOM(): HTMLElement {
    const span = document.createElement('span');
    span.className = 'cm-obs-bullet';
    span.textContent = '•';
    return span;
  }
}

class HrWidget extends WidgetType {
  eq(): boolean {
    return true;
  }
  toDOM(): HTMLElement {
    const hr = document.createElement('div');
    hr.className = 'cm-obs-hr';
    return hr;
  }
}

interface DecoEntry {
  from: number;
  to: number;
  order: number; // 0 = line, 1 = replace/widget, 2 = mark
  deco: Decoration;
}

function buildLivePreviewDecorations(
  view: EditorView,
  resolvedTitlesLower: Set<string>
): DecorationSet {
  const state = view.state;
  const activeLines = new Set<number>();
  for (const range of state.selection.ranges) {
    const startLine = state.doc.lineAt(range.from).number;
    const endLine = state.doc.lineAt(range.to).number;
    for (let ln = startLine; ln <= endLine; ln++) {
      activeLines.add(ln);
    }
  }

  // Track fenced code blocks across full doc cleanly
  const codeBlockLines = new Set<number>();
  let inCodeFence = false;
  for (let i = 1; i <= state.doc.lines; i++) {
    const text = state.doc.line(i).text;
    if (/^\s*```/.test(text)) {
      codeBlockLines.add(i);
      inCodeFence = !inCodeFence;
    } else if (inCodeFence) {
      codeBlockLines.add(i);
    }
  }

  const entries: DecoEntry[] = [];
  const processedLines = new Set<number>();

  for (const { from, to } of view.visibleRanges) {
    let ln = state.doc.lineAt(from).number;
    const endLn = state.doc.lineAt(to).number;

    for (; ln <= endLn; ln++) {
      if (processedLines.has(ln)) continue;
      processedLines.add(ln);

      const line = state.doc.line(ln);
      const text = line.text;
      const isLineActive = activeLines.has(ln);

      if (codeBlockLines.has(ln)) {
        entries.push({
          from: line.from,
          to: line.from,
          order: 0,
          deco: Decoration.line({ class: 'cm-obs-code-block-line' }),
        });
        continue;
      }

      // Horizontal rule
      if (!isLineActive && /^\s*(?:---+|___+|\*\*\*+)\s*$/.test(text)) {
        entries.push({
          from: line.from,
          to: line.to,
          order: 1,
          deco: Decoration.replace({ widget: new HrWidget() }),
        });
        continue;
      }

      // Headings
      const headingMatch = /^(#{1,4})\s+(.*)$/.exec(text);
      if (headingMatch) {
        const level = headingMatch[1].length;
        entries.push({
          from: line.from,
          to: line.from,
          order: 0,
          deco: Decoration.line({ class: `cm-obs-h${level}` }),
        });
        if (!isLineActive) {
          const markerEnd = line.from + headingMatch[1].length + 1;
          entries.push({
            from: line.from,
            to: markerEnd,
            order: 1,
            deco: Decoration.replace({}),
          });
        }
      }

      // Blockquote (clean warm paper surface, zero thick border-l stripes)
      const quoteMatch = /^(\s*>\s?)(.*)$/.exec(text);
      if (quoteMatch) {
        entries.push({
          from: line.from,
          to: line.from,
          order: 0,
          deco: Decoration.line({ class: 'cm-obs-quote-line' }),
        });
        if (!isLineActive) {
          entries.push({
            from: line.from,
            to: line.from + quoteMatch[1].length,
            order: 1,
            deco: Decoration.replace({}),
          });
        }
      }

      // Task checkbox (- [ ] or - [x])
      const taskMatch = /^(\s*[-*]\s)(\[([ xX])\])(\s?)(.*)$/.exec(text);
      let lineReplaceFloor = line.from;
      if (taskMatch) {
        const checked = taskMatch[3].toLowerCase() === 'x';
        if (checked) {
          entries.push({
            from: line.from,
            to: line.from,
            order: 0,
            deco: Decoration.line({ class: 'cm-obs-task-done' }),
          });
        }
        const prefixEnd = line.from + taskMatch[1].length;
        const bracketFrom = prefixEnd;
        const bracketTo = bracketFrom + taskMatch[2].length;
        if (!isLineActive) {
          entries.push({
            from: line.from + taskMatch[1].indexOf(taskMatch[1].trimStart()),
            to: bracketTo,
            order: 1,
            deco: Decoration.replace({
              widget: new CheckboxWidget(checked, bracketFrom),
            }),
          });
          lineReplaceFloor = bracketTo;
        }
      } else {
        // Bullet list item
        const bulletMatch = /^(\s*)([-*])(\s+)(.*)$/.exec(text);
        if (bulletMatch && !isLineActive) {
          const markerFrom = line.from + bulletMatch[1].length;
          const markerTo = markerFrom + bulletMatch[2].length;
          entries.push({
            from: markerFrom,
            to: markerTo,
            order: 1,
            deco: Decoration.replace({ widget: new BulletWidget() }),
          });
          lineReplaceFloor = markerTo;
        }
      }

      // Inline Wikilinks [[Target#Heading|Alias]]
      const wikiRegex = /\[\[([^\]\n]+)\]\]/g;
      const occupiedReplaces: { from: number; to: number }[] = [];
      let wm: RegExpExecArray | null;
      while ((wm = wikiRegex.exec(text)) !== null) {
        const absFrom = line.from + wm.index;
        const absTo = absFrom + wm[0].length;
        if (absFrom < lineReplaceFloor) continue;
        const inner = wm[1];
        const pipeIdx = inner.indexOf('|');
        const targetPart = pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner;
        const [rawTarget, rawHeading] = targetPart.split('#');
        const targetTitle = (rawTarget || '').trim();
        const heading = rawHeading?.trim() || '';
        const isResolved = resolvedTitlesLower.has(targetTitle.toLowerCase());

        // Determine visible display span inside [[ ... ]]
        const contentStart = absFrom + 2;
        const contentEnd = absTo - 2;
        const visibleStart =
          pipeIdx >= 0 ? contentStart + pipeIdx + 1 : contentStart;

        entries.push({
          from: visibleStart,
          to: contentEnd,
          order: 2,
          deco: Decoration.mark({
            class: isResolved
              ? 'cm-obs-wikilink'
              : 'cm-obs-wikilink cm-obs-wikilink-unresolved',
            attributes: {
              'data-wikilink-target': targetTitle,
              'data-wikilink-heading': heading,
            },
          }),
        });

        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: visibleStart,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: contentEnd,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      const overlaps = (f: number, t: number) =>
        f < lineReplaceFloor ||
        occupiedReplaces.some((r) => f < r.to && t > r.from);

      // Inline Code (`...`)
      const codeRegex = /`([^`\n]+)`/g;
      let cm: RegExpExecArray | null;
      while ((cm = codeRegex.exec(text)) !== null) {
        const absFrom = line.from + cm.index;
        const absTo = absFrom + cm[0].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom + 1,
          to: absTo - 1,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-inline-code' }),
        });
        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: absFrom + 1,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: absTo - 1,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      // Inline Highlight (==...==)
      const hlRegex = /==([^=\n]+)==/g;
      let hm: RegExpExecArray | null;
      while ((hm = hlRegex.exec(text)) !== null) {
        const absFrom = line.from + hm.index;
        const absTo = absFrom + hm[0].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom + 2,
          to: absTo - 2,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-highlight' }),
        });
        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: absFrom + 2,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: absTo - 2,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      // Bold (**...**)
      const boldRegex = /\*\*([^*\n]+)\*\*/g;
      let bm: RegExpExecArray | null;
      while ((bm = boldRegex.exec(text)) !== null) {
        const absFrom = line.from + bm.index;
        const absTo = absFrom + bm[0].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom + 2,
          to: absTo - 2,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-bold' }),
        });
        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: absFrom + 2,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: absTo - 2,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      // Italic (*...*) — avoid **
      const italicRegex = /(?<!\*)\*([^*\n]+)\*(?!\*)/g;
      let im: RegExpExecArray | null;
      while ((im = italicRegex.exec(text)) !== null) {
        const absFrom = line.from + im.index;
        const absTo = absFrom + im[0].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom + 1,
          to: absTo - 1,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-italic' }),
        });
        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: absFrom + 1,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: absTo - 1,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      // Strikethrough (~~...~~)
      const strikeRegex = /~~([^~\n]+)~~/g;
      let sm: RegExpExecArray | null;
      while ((sm = strikeRegex.exec(text)) !== null) {
        const absFrom = line.from + sm.index;
        const absTo = absFrom + sm[0].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom + 2,
          to: absTo - 2,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-strike' }),
        });
        if (!isLineActive) {
          entries.push({
            from: absFrom,
            to: absFrom + 2,
            order: 1,
            deco: Decoration.replace({}),
          });
          entries.push({
            from: absTo - 2,
            to: absTo,
            order: 1,
            deco: Decoration.replace({}),
          });
          occupiedReplaces.push({ from: absFrom, to: absTo });
        }
      }

      // Inline #tags (clean colored text, zero pills)
      const tagRegex = /(?:^|[\s(])(#[\p{L}\p{N}_-]*[\p{L}_-][\p{L}\p{N}_-]*)/gu;
      let tm: RegExpExecArray | null;
      while ((tm = tagRegex.exec(text)) !== null) {
        const hashOffset = tm[0].lastIndexOf('#');
        const absFrom = line.from + tm.index + hashOffset;
        const absTo = absFrom + tm[1].length;
        if (overlaps(absFrom, absTo)) continue;
        entries.push({
          from: absFrom,
          to: absTo,
          order: 2,
          deco: Decoration.mark({ class: 'cm-obs-tag' }),
        });
      }
    }
  }

  entries.sort((a, b) => a.from - b.from || a.order - b.order || a.to - b.to);

  const builder = new RangeSetBuilder<Decoration>();
  let lastPointReplaceEnd = -1;
  for (const item of entries) {
    if (item.order === 1) {
      if (item.from < lastPointReplaceEnd) continue;
      lastPointReplaceEnd = item.to;
    }
    builder.add(item.from, item.to, item.deco);
  }
  return builder.finish();
}

function createLivePreviewPlugin(callbacks: ObsidianEditorCallbacks): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        const titleSet = new Set(
          callbacks.getVaultNotes().map((n) => n.title.trim().toLowerCase())
        );
        this.decorations = buildLivePreviewDecorations(view, titleSet);
      }
      update(update: ViewUpdate) {
        if (
          update.docChanged ||
          update.selectionSet ||
          update.viewportChanged
        ) {
          const titleSet = new Set(
            callbacks.getVaultNotes().map((n) => n.title.trim().toLowerCase())
          );
          this.decorations = buildLivePreviewDecorations(update.view, titleSet);
        }
      }
    },
    { decorations: (v) => v.decorations }
  );
}

function wrapSelection(
  view: EditorView,
  before: string,
  after: string
): boolean {
  const { from, to } = view.state.selection.main;
  const selected = view.state.sliceDoc(from, to);
  if (
    selected.startsWith(before) &&
    selected.endsWith(after) &&
    selected.length >= before.length + after.length
  ) {
    const inner = selected.slice(before.length, selected.length - after.length);
    view.dispatch({
      changes: { from, to, insert: inner },
      selection: { anchor: from, head: from + inner.length },
    });
    return true;
  }
  view.dispatch({
    changes: { from, to, insert: `${before}${selected}${after}` },
    selection:
      selected.length > 0
        ? {
            anchor: from + before.length,
            head: from + before.length + selected.length,
          }
        : { anchor: from + before.length },
  });
  return true;
}

function smartListEnter(view: EditorView): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const line = view.state.doc.lineAt(sel.from);
  if (sel.from !== line.to) return false;

  const taskMatch = /^(\s*[-*]\s\[[ xX]\]\s)(.*)$/.exec(line.text);
  if (taskMatch) {
    if (!taskMatch[2].trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
      });
      return true;
    }
    const indent = /^(\s*)/.exec(line.text)?.[1] || '';
    view.dispatch({
      changes: { from: sel.from, insert: `\n${indent}- [ ] ` },
      selection: { anchor: sel.from + 1 + indent.length + 6 },
    });
    return true;
  }

  const bulletMatch = /^(\s*[-*]\s)(.*)$/.exec(line.text);
  if (bulletMatch) {
    if (!bulletMatch[2].trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
      });
      return true;
    }
    view.dispatch({
      changes: { from: sel.from, insert: `\n${bulletMatch[1]}` },
      selection: { anchor: sel.from + 1 + bulletMatch[1].length },
    });
    return true;
  }

  const numMatch = /^(\s*)(\d+)(\.\s)(.*)$/.exec(line.text);
  if (numMatch) {
    if (!numMatch[4].trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
      });
      return true;
    }
    const nextNum = Number(numMatch[2]) + 1;
    const insert = `\n${numMatch[1]}${nextNum}${numMatch[3]}`;
    view.dispatch({
      changes: { from: sel.from, insert },
      selection: { anchor: sel.from + insert.length },
    });
    return true;
  }

  return false;
}

function createObsidianCompletionSource(callbacks: ObsidianEditorCallbacks) {
  return (context: CompletionContext) => {
    // 1. [[wikilink]] or [[Note#heading]] completion
    const wikiMatch = context.matchBefore(/\[\[([^\]\n]*)$/);
    if (wikiMatch) {
      const inner = wikiMatch.text.slice(2);
      const from = wikiMatch.from + 2;
      const hashIdx = inner.indexOf('#');
      const notes = callbacks.getVaultNotes();

      if (hashIdx >= 0) {
        const targetName = inner.slice(0, hashIdx).trim();
        const headingQuery = inner.slice(hashIdx + 1).toLowerCase();
        const targetNote = notes.find(
          (n) => n.title.toLowerCase() === targetName.toLowerCase()
        );
        if (!targetNote) return null;
        const headings = extractHeadings(targetNote.content);
        const options: Completion[] = headings
          .filter((h) => h.text.toLowerCase().includes(headingQuery))
          .map((h) => ({
            label: `${targetNote.title}#${h.text}`,
            displayLabel: `${'#'.repeat(h.level)} ${h.text}`,
            detail: targetNote.title,
            type: 'variable',
            apply: (view, _completion, applyFrom, applyTo) => {
              const suffix =
                view.state.sliceDoc(applyTo, applyTo + 2) === ']]' ? '' : ']]';
              const insert = `${targetNote.title}#${h.text}${suffix}`;
              view.dispatch({
                changes: { from: applyFrom, to: applyTo, insert },
                selection: { anchor: applyFrom + insert.length },
              });
            },
          }));
        return { from, options, filter: false };
      }

      const query = inner.trim().toLowerCase();
      const filtered = notes.filter(
        (n) =>
          !query ||
          n.title.toLowerCase().includes(query) ||
          n.folder.toLowerCase().includes(query)
      );

      const options: Completion[] = filtered.map((n, idx) => ({
        label: n.title,
        detail: n.folder,
        type: 'text',
        boost: 100 - idx,
        apply: (view, _completion, applyFrom, applyTo) => {
          const hasClosing =
            view.state.sliceDoc(applyTo, applyTo + 2) === ']]';
          const insert = `${n.title}${hasClosing ? '' : ']]'}`;
          view.dispatch({
            changes: { from: applyFrom, to: applyTo, insert },
            selection: { anchor: applyFrom + insert.length },
          });
        },
      }));

      const exactExists = notes.some((n) => n.title.toLowerCase() === query);
      if (inner.trim() && !exactExists) {
        const newTitle = inner.trim();
        options.push({
          label: `+ 新建并链接「${newTitle}」`,
          detail: '创建新笔记',
          type: 'keyword',
          boost: -10,
          apply: (view, _completion, applyFrom, applyTo) => {
            callbacks.onCreateAndLinkNote(newTitle);
            const hasClosing =
              view.state.sliceDoc(applyTo, applyTo + 2) === ']]';
            const insert = `${newTitle}${hasClosing ? '' : ']]'}`;
            view.dispatch({
              changes: { from: applyFrom, to: applyTo, insert },
              selection: { anchor: applyFrom + insert.length },
            });
          },
        });
      }

      return { from, options, filter: false };
    }

    // 2. #tag completion
    const tagMatch = context.matchBefore(/(?:^|[\s(])#[\p{L}\p{N}_-]*$/u);
    if (tagMatch) {
      const hashOffset = tagMatch.text.lastIndexOf('#');
      const from = tagMatch.from + hashOffset + 1;
      const query = tagMatch.text.slice(hashOffset + 1).toLowerCase();
      const allTags = callbacks.getAllTags();
      const options: Completion[] = allTags
        .filter((t) => !query || t.toLowerCase().includes(query))
        .map((t) => ({
          label: t,
          displayLabel: `#${t}`,
          detail: '标签',
          type: 'keyword',
          apply: t,
        }));
      if (query && !allTags.some((t) => t.toLowerCase() === query)) {
        options.push({
          label: tagMatch.text.slice(hashOffset + 1),
          displayLabel: `+ 新标签 #${tagMatch.text.slice(hashOffset + 1)}`,
          detail: '新建',
          type: 'keyword',
        });
      }
      if (options.length === 0) return null;
      return { from, options, filter: false };
    }

    return null;
  };
}

const sourceHighlightStyle = HighlightStyle.define([
  { tag: tags.heading, color: 'var(--cm-ink-heading)', fontWeight: '700' },
  { tag: tags.strong, color: 'var(--cm-ink-primary)', fontWeight: '700' },
  { tag: tags.emphasis, color: 'var(--cm-ink-body)', fontStyle: 'italic' },
  { tag: tags.quote, color: 'var(--cm-ink-muted)', fontStyle: 'italic' },
  { tag: tags.monospace, color: 'var(--cm-code-ink)', fontFamily: 'var(--font-mono)' },
  { tag: tags.link, color: 'var(--cm-accent)', textDecoration: 'underline' },
  { tag: tags.meta, color: 'var(--cm-ink-faint)' },
  { tag: tags.processingInstruction, color: 'var(--cm-accent)' },
]);

function buildObsidianTheme(mode: NoteEditorViewMode): Extension {
  return EditorView.theme({
    '&': {
      height: '100%',
      backgroundColor: 'transparent',
      color: 'var(--cm-ink-primary)',
      fontSize: mode === 'source' ? '14px' : '15.5px',
      fontFamily: mode === 'source' ? 'var(--font-mono)' : 'var(--font-sans)',
    },
    '&.cm-focused': {
      outline: 'none',
    },
    '.cm-scroller': {
      overflow: 'auto',
      lineHeight: mode === 'source' ? '1.72' : '1.78',
      paddingBottom: '120px',
    },
    '.cm-content': {
      padding: '8px 0 40px',
      caretColor: 'var(--cm-accent)',
    },
    '.cm-line': {
      padding: '2px 4px',
      borderRadius: '6px',
    },
    '.cm-activeLine': {
      backgroundColor: 'var(--cm-active-line)',
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'var(--cm-accent-soft) !important',
    },
    '.cm-obs-h1': {
      fontFamily: 'var(--font-display)',
      fontSize: '26px',
      fontWeight: '600',
      lineHeight: '1.28',
      letterSpacing: '-0.02em',
      paddingTop: '10px',
      paddingBottom: '6px',
      color: 'var(--cm-ink-heading)',
    },
    '.cm-obs-h2': {
      fontFamily: 'var(--font-display)',
      fontSize: '20px',
      fontWeight: '600',
      lineHeight: '1.35',
      letterSpacing: '-0.015em',
      paddingTop: '14px',
      paddingBottom: '4px',
      color: 'var(--cm-ink-heading)',
    },
    '.cm-obs-h3': {
      fontFamily: 'var(--font-sans)',
      fontSize: '17px',
      fontWeight: '600',
      lineHeight: '1.42',
      paddingTop: '10px',
      paddingBottom: '2px',
      color: 'var(--cm-ink-sub)',
    },
    '.cm-obs-h4': {
      fontFamily: 'var(--font-sans)',
      fontSize: '15.5px',
      fontWeight: '600',
      color: 'var(--cm-ink-body)',
    },
    '.cm-obs-quote-line': {
      backgroundColor: 'var(--cm-quote-bg)',
      paddingLeft: '14px',
      paddingRight: '12px',
      color: 'var(--cm-ink-muted)',
      fontStyle: 'italic',
      borderRadius: '8px',
    },
    '.cm-obs-code-block-line': {
      backgroundColor: 'var(--cm-code-bg)',
      fontFamily: 'var(--font-mono)',
      fontSize: '13px',
      paddingLeft: '12px',
      paddingRight: '12px',
      color: 'var(--cm-ink-sub)',
    },
    '.cm-obs-bold': {
      fontWeight: '700',
      color: 'var(--cm-ink-heading)',
    },
    '.cm-obs-italic': {
      fontStyle: 'italic',
      color: 'var(--cm-ink-body)',
    },
    '.cm-obs-strike': {
      textDecoration: 'line-through',
      color: 'var(--cm-ink-muted)',
    },
    '.cm-obs-highlight': {
      backgroundColor: 'var(--cm-highlight-bg)',
      color: 'var(--cm-ink-heading)',
      borderRadius: '3px',
      padding: '0 3px',
    },
    '.cm-obs-inline-code': {
      fontFamily: 'var(--font-mono)',
      fontSize: '13px',
      backgroundColor: 'var(--cm-code-bg)',
      color: 'var(--cm-code-ink)',
      borderRadius: '5px',
      padding: '1px 5px',
    },
    '.cm-obs-wikilink': {
      color: 'var(--cm-accent)',
      fontWeight: '500',
      textDecoration: 'underline',
      textDecorationColor: 'var(--cm-accent-soft)',
      textUnderlineOffset: '3px',
      borderRadius: '4px',
      padding: '0 2px',
      cursor: 'pointer',
      transition: 'background-color 140ms ease, color 140ms ease',
    },
    '.cm-obs-wikilink:hover': {
      backgroundColor: 'var(--cm-accent-soft)',
      color: 'var(--cm-accent-hover)',
    },
    '.cm-obs-wikilink-unresolved': {
      color: 'var(--cm-ink-muted)',
      textDecorationStyle: 'dashed',
      textDecorationColor: 'var(--cm-ink-faint)',
    },
    '.cm-obs-tag': {
      color: 'var(--cm-tag-ink)',
      fontWeight: '500',
      fontSize: '0.92em',
    },
    '.cm-obs-checkbox': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '15px',
      height: '15px',
      borderRadius: '4px',
      border: '1.5px solid var(--cm-checkbox-border)',
      backgroundColor: 'var(--cm-checkbox-bg)',
      color: '#FFFFFF',
      marginRight: '8px',
      verticalAlign: '-2px',
      cursor: 'pointer',
      transition: 'all 140ms ease',
    },
    '.cm-obs-checkbox.is-checked': {
      backgroundColor: 'var(--cm-accent)',
      borderColor: 'var(--cm-accent)',
    },
    '.cm-obs-task-done': {
      color: 'var(--cm-ink-muted)',
    },
    '.cm-obs-bullet': {
      display: 'inline-block',
      color: 'var(--cm-ink-faint)',
      fontWeight: '700',
      marginRight: '2px',
    },
    '.cm-obs-hr': {
      height: '1px',
      backgroundColor: 'var(--cm-hr)',
      margin: '12px 0',
      width: '100%',
    },
    '.cm-obs-provenance-flash': {
      backgroundColor: 'var(--cm-highlight-bg)',
      borderRadius: '4px',
      padding: '1px 2px',
    },
    '.cm-obs-provenance-line': {
      backgroundColor: 'var(--cm-accent-soft)',
      boxShadow: 'inset 0 0 0 1px var(--cm-accent)',
    },
    '.cm-tooltip.cm-tooltip-autocomplete': {
      backgroundColor: 'var(--cm-tooltip-bg)',
      backdropFilter: 'blur(18px)',
      border: '1px solid var(--cm-tooltip-border)',
      borderRadius: '14px',
      boxShadow: '0 18px 40px -12px rgba(0, 0, 0, 0.35)',
      padding: '4px',
      fontFamily: 'var(--font-sans)',
      fontSize: '12.5px',
      overflow: 'hidden',
    },
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
      padding: '6px 10px',
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      color: 'var(--cm-ink-sub)',
    },
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: 'var(--cm-tooltip-active-bg)',
      color: 'var(--cm-tooltip-active-ink)',
    },
    '.cm-completionDetail': {
      fontSize: '11px',
      opacity: '0.68',
      fontStyle: 'normal',
      marginLeft: 'auto',
    },
  });
}

export function buildObsidianExtensions(
  mode: NoteEditorViewMode,
  callbacks: ObsidianEditorCallbacks,
  onDocChange: (nextDoc: string) => void
): Extension[] {
  const extensions: Extension[] = [
    history(),
    closeBrackets(),
    markdown(),
    syntaxHighlighting(sourceHighlightStyle),
    flashHighlightField,
    EditorView.lineWrapping,
    buildObsidianTheme(mode),
    autocompletion({
      override: [createObsidianCompletionSource(callbacks)],
      activateOnTyping: true,
      icons: false,
      maxRenderedOptions: 14,
    }),
    keymap.of([
      { key: 'Enter', run: smartListEnter },
      { key: 'Tab', run: indentMore, shift: indentLess },
      { key: 'Mod-b', run: (v) => wrapSelection(v, '**', '**') },
      { key: 'Mod-i', run: (v) => wrapSelection(v, '*', '*') },
      {
        key: 'Mod-k',
        run: (v) => wrapSelection(v, '[[', ']]'),
      },
      {
        key: 'Mod-e',
        run: () => {
          callbacks.onToggleModeShortcut();
          return true;
        },
      },
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
    ]),
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onDocChange(update.state.doc.toString());
      }
    }),
    EditorView.domEventHandlers({
      mousedown(e, view) {
        const target = (e.target as HTMLElement | null)?.closest(
          '[data-wikilink-target]'
        ) as HTMLElement | null;
        if (!target) return false;

        const targetTitle = target.getAttribute('data-wikilink-target') || '';
        const heading =
          target.getAttribute('data-wikilink-heading') || undefined;
        if (!targetTitle) return false;

        const isMod = e.metaKey || e.ctrlKey;
        const pos = view.posAtDOM(target);
        const lineNum = view.state.doc.lineAt(pos).number;
        const cursorLine = view.state.doc.lineAt(
          view.state.selection.main.head
        ).number;

        // If Mod+Click OR clicking rendered link on a non-active line (unless Alt held to edit)
        if (isMod || (lineNum !== cursorLine && !e.altKey)) {
          e.preventDefault();
          callbacks.onLeaveWikilink();
          callbacks.onOpenWikilink(targetTitle, heading, { split: isMod });
          return true;
        }
        return false;
      },
      mouseover(e) {
        const target = (e.target as HTMLElement | null)?.closest(
          '[data-wikilink-target]'
        ) as HTMLElement | null;
        if (!target) return false;
        const targetTitle = target.getAttribute('data-wikilink-target') || '';
        const heading =
          target.getAttribute('data-wikilink-heading') || undefined;
        if (!targetTitle) return false;
        callbacks.onHoverWikilink(
          targetTitle,
          heading,
          target.getBoundingClientRect()
        );
        return false;
      },
      mouseout(e) {
        const target = (e.target as HTMLElement | null)?.closest(
          '[data-wikilink-target]'
        );
        if (target) {
          callbacks.onLeaveWikilink();
        }
        return false;
      },
    }),
  ];

  if (mode === 'live') {
    extensions.push(createLivePreviewPlugin(callbacks));
  }

  return extensions;
}

export function createObsidianEditorState(
  doc: string,
  mode: NoteEditorViewMode,
  callbacks: ObsidianEditorCallbacks,
  onDocChange: (nextDoc: string) => void
): EditorState {
  return EditorState.create({
    doc,
    extensions: buildObsidianExtensions(mode, callbacks, onDocChange),
  });
}
