import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  block?: boolean;
}

interface Segment {
  type: 'text' | 'inline' | 'display';
  content: string;
}

function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      segments.push({ type: 'text', content: textBuf });
      textBuf = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (input[i] === '$') {
      if (input[i + 1] === '$') {
        const end = input.indexOf('$$', i + 2);
        if (end !== -1) {
          flushText();
          segments.push({
            type: 'display',
            content: input.slice(i + 2, end).trim(),
          });
          i = end + 2;
          continue;
        }
      } else {
        const end = input.indexOf('$', i + 1);
        if (end !== -1 && !input.slice(i + 1, end).includes('\n')) {
          flushText();
          segments.push({
            type: 'inline',
            content: input.slice(i + 1, end).trim(),
          });
          i = end + 1;
          continue;
        }
      }
    }

    textBuf += input[i];
    i++;
  }

  flushText();
  return segments;
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '', block = false }) => {
  const rendered = useMemo(() => {
    const segments = parseMathSegments(text);
    return segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
      }
      const html = katex.renderToString(seg.content, {
        displayMode: seg.type === 'display',
        throwOnError: false,
        strict: false,
      });
      if (seg.type === 'display') {
        return (
          <span
            key={idx}
            className="math-display"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }
      return (
        <span
          key={idx}
          className="math-inline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    });
  }, [text]);

  if (block) {
    return <div className={className}>{rendered}</div>;
  }
  return <span className={className}>{rendered}</span>;
};

export const PureFormula: React.FC<{ formula: string; display?: boolean }> = ({
  formula,
  display = true,
}) => {
  const html = useMemo(
    () =>
      katex.renderToString(formula, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      }),
    [formula, display]
  );

  return (
    <span
      className={display ? 'math-display' : 'math-inline'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
