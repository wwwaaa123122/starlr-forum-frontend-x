/** Markdown 渲染（服务端已严格 sanitize 的白名单策略在客户端保持一致：不引入 rehype-raw） */
import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { createLowlight } from 'lowlight';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import shell from 'highlight.js/lib/languages/shell';
import sql from 'highlight.js/lib/languages/sql';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import java from 'highlight.js/lib/languages/java';
import yaml from 'highlight.js/lib/languages/yaml';
import diff from 'highlight.js/lib/languages/diff';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import php from 'highlight.js/lib/languages/php';
import ruby from 'highlight.js/lib/languages/ruby';
import kotlin from 'highlight.js/lib/languages/kotlin';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import makefile from 'highlight.js/lib/languages/makefile';
import { cn } from './utils';
import { assetUrl } from '@/lib/base-url';

/** 仅注册论坛常见语言：避免 lowlight 默认 37 种 common 全量打入 vendor-markdown（首屏/详情页体积约减半） */
const lowlight = createLowlight({
  javascript,
  typescript,
  json,
  bash,
  shell,
  sql,
  css,
  xml,
  markdown,
  python,
  go,
  rust,
  java,
  yaml,
  diff,
  c,
  cpp,
  csharp,
  php,
  ruby,
  kotlin,
  dockerfile,
  makefile,
});

type HastNode = {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: { className?: unknown };
  children?: HastNode[];
};

function codeLanguage(node: HastNode): string | undefined {
  const list = node.properties?.className;
  if (!Array.isArray(list)) return undefined;
  let found: string | undefined;
  for (const value of list) {
    if (typeof value !== 'string') continue;
    if (value === 'no-highlight' || value === 'nohighlight') return undefined;
    const match = value.match(/^(?:language-)(.+)$/);
    if (match && !found) found = match[1];
  }
  return found;
}

function nodeText(node: HastNode): string {
  if (node.type === 'text') return node.value ?? '';
  if (!Array.isArray(node.children)) return '';
  return node.children.map(nodeText).join('');
}

/**
 * 精简版高亮插件：只处理 pre > code[class*=language-*]，
 * 未注册语言/高亮失败时保持纯文本（等价 rehype-highlight detect:false 的安全子集）。
 */
function rehypeHighlightSubset() {
  const walk = (node: HastNode, parentTag?: string): void => {
    if (node.tagName === 'code' && parentTag === 'pre') {
      const lang = codeLanguage(node);
      if (!lang) return;
      const current = Array.isArray(node.properties?.className) ? (node.properties!.className as string[]) : [];
      const className = current.includes('hljs') ? current : ['hljs', ...current];
      node.properties = { ...node.properties, className };
      try {
        const result = lowlight.highlight(lang, nodeText(node), { prefix: 'hljs-' });
        if (result.children.length > 0) {
          node.children = result.children as unknown as HastNode[];
        }
      } catch {
        // 未注册语言或高亮失败：保留纯文本（仍带 hljs 样式类）
      }
      return;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child, node.tagName);
    }
  };
  return (tree: unknown) => walk(tree as HastNode);
}

/** 仅允许 http/https/mailto 协议的链接（与后端 CSP 约定一致） */
const schema = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto', 'relative'],
  },
};

interface RichTextProps {
  content: string;
  className?: string;
}

export const RichText = memo(function RichText({ content, className }: RichTextProps) {
  return (
    <div className={cn('rich-text text-[15px] break-words', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, schema], [rehypeHighlightSubset]]}
        components={{
          a: ({ href, children }) => (
            <a href={assetUrl(href)} target="_blank" rel="noopener noreferrer nofollow">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
