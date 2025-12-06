import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  // Process markdown-style formatting
  const processMarkdown = (text: string): JSX.Element[] => {
    const lines = text.split('\n');
    const elements: JSX.Element[] = [];
    let currentList: string[] = [];
    let listType: 'ul' | 'ol' | null = null;
    let inCodeBlock = false;
    let codeBlockContent: string[] = [];
    let codeBlockLanguage = '';

    const flushList = () => {
      if (currentList.length > 0 && listType) {
        const ListComponent = listType === 'ul' ? 'ul' : 'ol';
        const listClass = listType === 'ul' 
          ? "list-disc list-inside my-2 pl-4 space-y-1"
          : "list-decimal list-inside my-2 pl-4 space-y-1";
        elements.push(
          <ListComponent key={elements.length} className={listClass}>
            {currentList.map((item, index) => (
              <li key={index} className="text-sm leading-relaxed">
                {processInlineFormatting(item)}
              </li>
            ))}
          </ListComponent>
        );
        currentList = [];
        listType = null;
      }
    };

    const flushCodeBlock = () => {
      if (codeBlockContent.length > 0) {
        elements.push(
          <pre key={elements.length} className="bg-slate-800 text-slate-100 p-3 rounded-lg my-3 overflow-x-auto">
            <code className="text-sm font-mono">
              {codeBlockContent.join('\n')}
            </code>
          </pre>
        );
        codeBlockContent = [];
        codeBlockLanguage = '';
      }
    };

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      
      if (!trimmedLine) {
        flushList();
        elements.push(<br key={`br-${index}`} />);
        return;
      }

      // Headers
      if (trimmedLine.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-slate-800">
            {processInlineFormatting(trimmedLine.substring(4))}
          </h3>
        );
      } else if (trimmedLine.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={index} className="text-xl font-semibold mt-4 mb-2 text-slate-800">
            {processInlineFormatting(trimmedLine.substring(3))}
          </h2>
        );
      } else if (trimmedLine.startsWith('# ')) {
        flushList();
        elements.push(
          <h1 key={index} className="text-2xl font-bold mt-4 mb-3 text-slate-800">
            {processInlineFormatting(trimmedLine.substring(2))}
          </h1>
        );
      }
      // Unordered lists
      else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        if (listType !== 'ul') {
          flushList();
          listType = 'ul';
        }
        currentList.push(trimmedLine.substring(2));
      }
      // Ordered lists
      else if (/^\d+\.\s/.test(trimmedLine)) {
        if (listType !== 'ol') {
          flushList();
          listType = 'ol';
        }
        currentList.push(trimmedLine.replace(/^\d+\.\s/, ''));
      }
      // Code blocks
      else if (trimmedLine.startsWith('```')) {
        flushList();
        if (inCodeBlock) {
          // End of code block
          flushCodeBlock();
          inCodeBlock = false;
        } else {
          // Start of code block
          codeBlockLanguage = trimmedLine.substring(3).trim();
          inCodeBlock = true;
        }
        return;
      }
      // Content inside code block
      else if (inCodeBlock) {
        codeBlockContent.push(line); // Keep original indentation
        return;
      }
      // Blockquotes
      else if (trimmedLine.startsWith('> ')) {
        flushList();
        elements.push(
          <blockquote key={index} className="border-l-4 border-blue-500 pl-4 py-2 my-2 bg-slate-50 rounded-r">
            <p className="text-sm text-slate-700 italic">
              {processInlineFormatting(trimmedLine.substring(2))}
            </p>
          </blockquote>
        );
      }
      // Regular paragraphs
      else {
        flushList();
        elements.push(
          <p key={index} className="text-sm leading-relaxed mb-2">
            {processInlineFormatting(trimmedLine)}
          </p>
        );
      }
    });

    // Flush any remaining list or code block
    flushList();
    flushCodeBlock();

    return elements;
  };

  // Process inline formatting like **bold** and *italic*
  const processInlineFormatting = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let currentIndex = 0;
    let partIndex = 0;

    // Handle **bold** text
    const boldRegex = /\*\*(.*?)\*\*/g;
    let lastIndex = 0;
    let match;

    while ((match = boldRegex.exec(text)) !== null) {
      // Add text before the bold
      if (match.index > lastIndex) {
        const beforeText = text.substring(lastIndex, match.index);
        parts.push(...processItalics(beforeText, partIndex));
        partIndex += beforeText.length;
      }
      
      // Add bold text
      parts.push(
        <strong key={`bold-${partIndex}`} className="font-semibold">
          {match[1]}
        </strong>
      );
      partIndex += match[1].length;
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.substring(lastIndex);
      parts.push(...processItalics(remainingText, partIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  // Process *italic* text
  const processItalics = (text: string, startIndex: number): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    const italicRegex = /(?<!\*)\*(?!\*)([^*]+?)(?<!\*)\*(?!\*)/g;
    let lastIndex = 0;
    let match;
    let partIndex = startIndex;

    while ((match = italicRegex.exec(text)) !== null) {
      // Add text before the italic
      if (match.index > lastIndex) {
        const beforeText = text.substring(lastIndex, match.index);
        parts.push(...processOtherFormatting(beforeText, partIndex));
        partIndex += beforeText.length;
      }
      
      // Add italic text
      parts.push(
        <em key={`italic-${partIndex}`} className="italic">
          {match[1]}
        </em>
      );
      partIndex += match[1].length;
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.substring(lastIndex);
      parts.push(...processOtherFormatting(remainingText, partIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  // Process other formatting like `code` and links
  const processOtherFormatting = (text: string, startIndex: number): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let currentText = text;
    let partIndex = startIndex;

    // Handle `inline code`
    const codeRegex = /`([^`]+)`/g;
    let lastIndex = 0;
    let match;

    while ((match = codeRegex.exec(currentText)) !== null) {
      // Add text before the code
      if (match.index > lastIndex) {
        parts.push(currentText.substring(lastIndex, match.index));
      }
      
      // Add code text
      parts.push(
        <code key={`code-${partIndex}`} className="bg-slate-200 px-1.5 py-0.5 rounded text-xs font-mono">
          {match[1]}
        </code>
      );
      partIndex += match[1].length;
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < currentText.length) {
      parts.push(currentText.substring(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  return (
    <div className={`prose prose-sm max-w-none ${className}`}>
      {processMarkdown(content)}
    </div>
  );
};
