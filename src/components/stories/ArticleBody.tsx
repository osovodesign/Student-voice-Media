import { useState, type ReactNode } from 'react';
import { FileText } from 'lucide-react';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import type { ArticleMediaItem } from '@/src/types/domain';

type Block =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; text: string };

function renderInlineEmphasis(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={keyCounter++} className="font-semibold text-[#242323]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyCounter++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function parseEditorialBody(body: string): Block[] {
  const normalized = body.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const rawChunks = normalized.split(/\n{2,}/);
  const blocks: Block[] = [];

  for (const rawChunk of rawChunks) {
    const chunk = rawChunk.trim();
    if (!chunk) continue;

    const lines = chunk.split('\n').map((line) => line.trim());

    if (lines.length === 1 && lines[0].startsWith('## ')) {
      blocks.push({ type: 'h2', text: lines[0].slice(3).trim() });
      continue;
    }

    if (lines.length === 1 && lines[0].startsWith('### ')) {
      blocks.push({ type: 'h3', text: lines[0].slice(4).trim() });
      continue;
    }

    if (lines.every((line) => line.startsWith('> '))) {
      blocks.push({
        type: 'quote',
        text: lines.map((line) => line.slice(2).trim()).join(' '),
      });
      continue;
    }

    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      blocks.push({
        type: 'ul',
        items: lines.map((line) => line.replace(/^[-*]\s+/, '').trim()),
      });
      continue;
    }

    if (lines.every((line) => /^\d+\.\s+/.test(line))) {
      blocks.push({
        type: 'ol',
        items: lines.map((line) => line.replace(/^\d+\.\s+/, '').trim()),
      });
      continue;
    }

    blocks.push({ type: 'p', text: lines.join(' ') });
  }

  return blocks;
}

export function ArticleBody({ body }: { body: string }) {
  const blocks = parseEditorialBody(body);

  return (
    <div className="space-y-6 text-[1.0625rem] leading-[1.8] text-[#242323]/92">
      {blocks.map((block, index) => {
        if (block.type === 'h2') {
          return (
            <h2 key={index} className="type-h3 text-[#242323] pt-4">
              {block.text}
            </h2>
          );
        }

        if (block.type === 'h3') {
          return (
            <h3 key={index} className="type-h4 text-[#242323] pt-2">
              {block.text}
            </h3>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={index}
              className="my-8 border-y border-[#DED8CE] py-6 px-2 font-editorial italic text-[1.375rem] leading-[1.45] text-[#242323]"
            >
              “{renderInlineEmphasis(block.text)}”
            </blockquote>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={index} className="list-disc pl-6 space-y-2 marker:text-[#702B3A]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineEmphasis(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={index} className="list-decimal pl-6 space-y-2 marker:text-[#702B3A] marker:font-medium">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineEmphasis(item)}</li>
              ))}
            </ol>
          );
        }

        return <p key={index}>{renderInlineEmphasis(block.text)}</p>;
      })}
    </div>
  );
}

function SupportingImageFigure({ item, index }: { item: ArticleMediaItem; index: number }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <figure className="rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]/50 p-5 space-y-1.5">
        <p className="text-[0.875rem] font-medium text-[#242323]">
          Supporting image unavailable
        </p>
        {item.caption && (
          <figcaption className="text-[0.8125rem] font-editorial italic text-[#706C68]">
            Fig. {index + 1} — {item.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className="space-y-2.5">
      <div className="overflow-hidden rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]">
        <img
          src={item.url}
          alt={item.altText || item.caption || `Supporting figure ${index + 1}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-auto object-cover"
        />
      </div>
      {item.caption && (
        <figcaption className="text-[0.875rem] font-editorial italic text-[#706C68]">
          Fig. {index + 1} — {item.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function SupportingMediaGallery({ media }: { media?: ArticleMediaItem[] }) {
  const safeMedia = (media ?? []).filter((item) => item.url && isSafeMediaUrl(item.url));
  if (safeMedia.length === 0) return null;

  return (
    <section aria-labelledby="supporting-media-heading" className="border-t border-[#DED8CE] pt-8 space-y-6">
      <h2 id="supporting-media-heading" className="type-h4 text-[#242323]">
        Supporting Media
      </h2>

      <div className="space-y-6">
        {safeMedia.map((item, index) => {
          if (item.type === 'image') {
            return <SupportingImageFigure key={`${item.url}-${index}`} item={item} index={index} />;
          }

          if (item.type === 'audio') {
            return (
              <figure
                key={`${item.url}-${index}`}
                className="rounded-[8px] border border-[#DED8CE] bg-white p-5 space-y-3"
              >
                <p className="text-[0.8125rem] font-semibold text-[#702B3A]">Audio Recording</p>
                <audio controls preload="metadata" src={item.url} className="w-full">
                  Your browser does not support audio playback.
                </audio>
                {item.caption && (
                  <figcaption className="text-[0.875rem] text-[#706C68]">{item.caption}</figcaption>
                )}
              </figure>
            );
          }

          if (item.type === 'video') {
            return (
              <figure key={`${item.url}-${index}`} className="space-y-2.5">
                <div className="overflow-hidden rounded-[8px] border border-[#DED8CE] bg-[#242323]">
                  <video controls preload="metadata" src={item.url} className="w-full max-h-[480px]">
                    Your browser does not support video playback.
                  </video>
                </div>
                {item.caption && (
                  <figcaption className="text-[0.875rem] font-editorial italic text-[#706C68]">
                    {item.caption}
                  </figcaption>
                )}
              </figure>
            );
          }

          return (
            <div
              key={`${item.url}-${index}`}
              className="rounded-[8px] border border-[#DED8CE] bg-white p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <FileText className="h-5 w-5 text-[#702B3A] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-medium text-[#242323] truncate">
                    {item.caption || item.altText || 'Reference document'}
                  </p>
                  {item.mimeType && (
                    <p className="text-[0.8125rem] text-[#706C68]">{item.mimeType}</p>
                  )}
                </div>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[0.875rem] font-semibold text-[#702B3A] hover:underline whitespace-nowrap shrink-0"
              >
                Open file
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
