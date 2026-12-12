import React from 'react';
import { Check } from 'lucide-react';

interface MarkdownReadingViewProps {
  content: string;
  resolvedTitlesLower: Set<string>;
  highlightSnippet?: string;
  onToggleCheckbox: (lineIndex: number, nextChecked: boolean) => void;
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
  onClickTag: (tag: string) => void;
}

export const MarkdownReadingView: React.FC<MarkdownReadingViewProps> = ({
  content,
  resolvedTitlesLower,
  highlightSnippet,
  onToggleCheckbox,
  onOpenWikilink,
  onHoverWikilink,
  onLeaveWikilink,
  onClickTag,
}) => {
  const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
    const tokenRegex =
      /(\[\[[^\]\n]+\]\]|\*\*[^*\n]+\*\*|==[^=\n]+==|`[^`\n]+`|(?<!\*)\*[^*\n]+\*(?!\*)|~~[^~\n]+~~|(?:^|(?<=[\s(]))#[\p{L}\p{N}_-]*[\p{L}_-][\p{L}\p{N}_-]*)/gu;

    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let m: RegExpExecArray | null;
    let idx = 0;

    const pushTextWithSnippet = (segment: string, segKey: string) => {
      if (!segment) return;
      if (highlightSnippet && highlightSnippet.trim().length >= 3) {
        const needle = highlightSnippet.trim().slice(0, 18).toLowerCase();
        const pos = segment.toLowerCase().indexOf(needle);
        if (pos !== -1) {
          const matchLen = Math.min(
            segment.length - pos,
            highlightSnippet.trim().length
          );
          nodes.push(
            <React.Fragment key={segKey}>
              {segment.slice(0, pos)}
              <mark className="bg-amber-300/80 dark:bg-[#E28564]/35 text-stone-950 dark:text-[#F3F2EE] rounded px-0.5">
                {segment.slice(pos, pos + matchLen)}
              </mark>
              {segment.slice(pos + matchLen)}
            </React.Fragment>
          );
          return;
        }
      }
      nodes.push(<React.Fragment key={segKey}>{segment}</React.Fragment>);
    };

    while ((m = tokenRegex.exec(text)) !== null) {
      if (m.index > lastIndex) {
        pushTextWithSnippet(
          text.slice(lastIndex, m.index),
          `${keyPrefix}-t-${idx++}`
        );
      }

      const token = m[0];
      const tokKey = `${keyPrefix}-k-${idx++}`;

      if (token.startsWith('[[') && token.endsWith(']]')) {
        const inner = token.slice(2, -2);
        const [targetPart, aliasPart] = inner.split('|');
        const [rawTarget, rawHeading] = targetPart.split('#');
        const targetTitle = (rawTarget || '').trim();
        const heading = rawHeading?.trim() || undefined;
        const display =
          aliasPart?.trim() ||
          (heading ? `${targetTitle} › ${heading}` : targetTitle);
        const isResolved = resolvedTitlesLower.has(targetTitle.toLowerCase());

        nodes.push(
          <button
            key={tokKey}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLeaveWikilink();
              onOpenWikilink(targetTitle, heading, {
                split: e.metaKey || e.ctrlKey,
              });
            }}
            onMouseEnter={(e) =>
              onHoverWikilink(
                targetTitle,
                heading,
                e.currentTarget.getBoundingClientRect()
              )
            }
            onMouseLeave={onLeaveWikilink}
            className={`inline underline underline-offset-4 decoration-1 transition-colors rounded px-0.5 cursor-pointer ${
              isResolved
                ? 'text-amber-800 dark:text-[#E89373] decoration-amber-700/40 dark:decoration-[#E89373]/40 hover:bg-amber-700/10 dark:hover:bg-[#E28564]/15 hover:text-amber-950 dark:hover:text-[#F2A98E] font-medium'
                : 'text-stone-500 dark:text-zinc-400 decoration-dashed decoration-stone-400 dark:decoration-zinc-600 hover:text-stone-800 dark:hover:text-zinc-200'
            }`}
          >
            {display}
          </button>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        nodes.push(
          <strong key={tokKey} className="font-semibold text-stone-950 dark:text-[#FAFAF9]">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('==') && token.endsWith('==')) {
        nodes.push(
          <mark
            key={tokKey}
            className="bg-amber-200/75 dark:bg-[#E28564]/30 text-stone-950 dark:text-[#FAFAF9] rounded px-1"
          >
            {token.slice(2, -2)}
          </mark>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        nodes.push(
          <code
            key={tokKey}
            className="font-mono-tabular text-[13px] bg-stone-900/6 dark:bg-white/[0.08] text-amber-900 dark:text-[#F5B99B] rounded px-1.5 py-0.5"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('~~') && token.endsWith('~~')) {
        nodes.push(
          <del key={tokKey} className="text-stone-400 dark:text-zinc-500 line-through">
            {token.slice(2, -2)}
          </del>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        nodes.push(
          <em key={tokKey} className="italic text-stone-700 dark:text-zinc-300">
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith('#')) {
        const tagName = token.slice(1);
        nodes.push(
          <button
            key={tokKey}
            type="button"
            onClick={() => onClickTag(tagName)}
            className="inline text-sky-800 dark:text-sky-400 hover:text-sky-950 dark:hover:text-sky-300 hover:underline font-medium text-[0.92em] cursor-pointer"
          >
            {token}
          </button>
        );
      }

      lastIndex = m.index + token.length;
    }

    if (lastIndex < text.length) {
      pushTextWithSnippet(text.slice(lastIndex), `${keyPrefix}-tail`);
    }
    return nodes;
  };

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^\s*```/.test(line)) {
      const start = i;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`code-${start}`}
          className="my-3 rounded-xl bg-stone-900/[0.045] dark:bg-[#0D0D11] dark:border dark:border-white/[0.08] px-4 py-3 font-mono-tabular text-[13px] leading-relaxed text-stone-800 dark:text-zinc-200 overflow-x-auto"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(
        <hr key={`hr-${i}`} className="my-5 border-t border-stone-900/10 dark:border-white/[0.1]" />
      );
      i++;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const cls =
        level === 1
          ? 'font-display text-[25px] font-semibold tracking-tight text-stone-950 dark:text-[#FAFAF9] mt-3 mb-2'
          : level === 2
            ? 'font-display text-[19px] font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] mt-6 mb-2'
            : level === 3
              ? 'text-[16.5px] font-semibold text-stone-900 dark:text-zinc-100 mt-4 mb-1.5'
              : 'text-[15px] font-semibold text-stone-800 dark:text-zinc-200 mt-3 mb-1';
      blocks.push(
        <div
          key={`h-${i}`}
          data-reading-line={i + 1}
          className={cls}
        >
          {renderInline(text, `h-${i}`)}
        </div>
      );
      i++;
      continue;
    }

    const quoteMatch = /^\s*>\s?(.*)$/.exec(line);
    if (quoteMatch) {
      const start = i;
      const qLines: string[] = [quoteMatch[1]];
      i++;
      while (i < lines.length) {
        const nextQ = /^\s*>\s?(.*)$/.exec(lines[i]);
        if (!nextQ) break;
        qLines.push(nextQ[1]);
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${start}`}
          className="my-3 rounded-xl bg-stone-900/[0.035] dark:bg-white/[0.035] dark:border dark:border-white/[0.06] px-4 py-3 text-[14.5px] italic leading-relaxed text-stone-700 dark:text-zinc-300"
        >
          {qLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
              {renderInline(ql, `q-${start}-${idx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    const taskMatch = /^(\s*)[-*]\s\[([ xX])\]\s(.*)$/.exec(line);
    if (taskMatch) {
      const lineIdx = i;
      const checked = taskMatch[2].toLowerCase() === 'x';
      const indentPx = Math.min(4, Math.floor(taskMatch[1].length / 2)) * 18;
      blocks.push(
        <div
          key={`task-${i}`}
          style={{ paddingLeft: indentPx }}
          className="flex items-start gap-2.5 py-1 text-[15px] leading-[1.72]"
        >
          <button
            type="button"
            onClick={() => onToggleCheckbox(lineIdx, !checked)}
            className={`mt-1.5 w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
              checked
                ? 'bg-amber-700 dark:bg-[#E28564] border-amber-700 dark:border-[#E28564] text-white dark:text-[#0B0B0E]'
                : 'bg-white dark:bg-[#16161B] border-stone-900/25 dark:border-white/[0.25] hover:border-amber-700 dark:hover:border-[#E28564]'
            }`}
            aria-label={checked ? '取消勾选' : '勾选完成'}
          >
            {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
          </button>
          <span className={checked ? 'text-stone-400 dark:text-zinc-500' : 'text-stone-800 dark:text-zinc-200'}>
            {renderInline(taskMatch[3], `task-${i}`)}
          </span>
        </div>
      );
      i++;
      continue;
    }

    const bulletMatch = /^(\s*)[-*]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      const indentPx = Math.min(4, Math.floor(bulletMatch[1].length / 2)) * 18;
      blocks.push(
        <div
          key={`ul-${i}`}
          style={{ paddingLeft: indentPx }}
          className="flex items-start gap-2.5 py-0.5 text-[15px] leading-[1.74] text-stone-800 dark:text-zinc-200"
        >
          <span aria-hidden="true" className="text-stone-400 dark:text-zinc-500 font-bold mt-0.5">
            •
          </span>
          <div className="min-w-0 flex-1">
            {renderInline(bulletMatch[2], `ul-${i}`)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    const numMatch = /^(\s*)(\d+)\.\s+(.*)$/.exec(line);
    if (numMatch) {
      const indentPx = Math.min(4, Math.floor(numMatch[1].length / 2)) * 18;
      blocks.push(
        <div
          key={`ol-${i}`}
          style={{ paddingLeft: indentPx }}
          className="flex items-start gap-2 py-0.5 text-[15px] leading-[1.74] text-stone-800 dark:text-zinc-200"
        >
          <span className="font-mono-tabular text-xs font-semibold text-stone-500 dark:text-zinc-400 mt-1.5 shrink-0">
            {numMatch[2]}.
          </span>
          <div className="min-w-0 flex-1">
            {renderInline(numMatch[3], `ol-${i}`)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    blocks.push(
      <p
        key={`p-${i}`}
        data-reading-line={i + 1}
        className="my-2.5 text-[15.5px] leading-[1.78] text-stone-800 dark:text-zinc-200"
      >
        {renderInline(line, `p-${i}`)}
      </p>
    );
    i++;
  }

  return <div className="pb-24">{blocks}</div>;
};
