'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toEditorHtml } from '@/components/surveys/rich-text-utils';
import styles from './SurveySettingsRichText.module.css';

interface SurveySettingsRichTextProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  toolbarPosition?: 'top' | 'bottom';
  className?: string;
}

function toDefaultHtml(value: string): string {
  const html = toEditorHtml(value).trim();
  if (!html) return '<p></p>';
  if (/^<(p|div|ul|ol|h[1-6])\b/i.test(html)) return html;
  return `<p>${html}</p>`;
}

export function SurveySettingsRichText({
  value,
  onChange,
  ariaLabel,
  toolbarPosition = 'top',
  className,
}: SurveySettingsRichTextProps) {
  const [isHtml, setIsHtml] = useState(false);
  const [htmlText, setHtmlText] = useState(() => toDefaultHtml(value));
  const editorRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const lastEmittedHtmlRef = useRef(toDefaultHtml(value));
  onChangeRef.current = onChange;

  const emitHtml = useCallback((html: string) => {
    setHtmlText(html);
    if (html === lastEmittedHtmlRef.current) return;
    lastEmittedHtmlRef.current = html;
    onChangeRef.current(html);
  }, []);

  useEffect(() => {
    const next = toDefaultHtml(value);
    if (next === lastEmittedHtmlRef.current) return;
    lastEmittedHtmlRef.current = next;
    setHtmlText(next);
    if (editorRef.current && !isHtml) {
      editorRef.current.innerHTML = next;
    }
  }, [value, isHtml]);

  useEffect(() => {
    if (!isHtml && editorRef.current) {
      editorRef.current.innerHTML = htmlText;
    }
  }, [isHtml]); // eslint-disable-line react-hooks/exhaustive-deps

  function applyCommand(command: string): void {
    if (isHtml) return;
    editorRef.current?.focus();
    document.execCommand(command, false);
    if (editorRef.current) {
      emitHtml(editorRef.current.innerHTML);
    }
  }

  const toolbar = (
    <div className={styles.toolbar} role="toolbar" aria-label={`${ariaLabel} formatting`}>
      <button
        type="button"
        className={styles.toolBtn}
        title="Bold"
        aria-label="Bold"
        disabled={isHtml}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => applyCommand('bold')}
      >
        <strong>B</strong>
      </button>
      <button
        type="button"
        className={styles.toolBtn}
        title="Italic"
        aria-label="Italic"
        disabled={isHtml}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => applyCommand('italic')}
      >
        <em>I</em>
      </button>
      <button
        type="button"
        className={styles.toolBtn}
        title="Underline"
        aria-label="Underline"
        disabled={isHtml}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => applyCommand('underline')}
      >
        <u>U</u>
      </button>
      <span className={styles.divider} aria-hidden />
      <button
        type="button"
        className={styles.toolBtn}
        title="Bulleted list"
        aria-label="Bulleted list"
        disabled={isHtml}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => applyCommand('insertUnorderedList')}
      >
        <span className="wm-format-list-bulleted" aria-hidden />
      </button>
      <button
        type="button"
        className={styles.toolBtn}
        title="Numbered list"
        aria-label="Numbered list"
        disabled={isHtml}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => applyCommand('insertOrderedList')}
      >
        <span className="wm-format-list-numbered" aria-hidden />
      </button>
      <span className={styles.spacer} aria-hidden />
      <button
        type="button"
        className={`${styles.toolBtn} ${styles.htmlBtn} ${isHtml ? styles.toolBtnActive : ''}`}
        title="Toggle HTML source"
        aria-label="Toggle HTML source"
        aria-pressed={isHtml}
        onClick={() => setIsHtml((prev) => !prev)}
      >
        &lt;/&gt;
      </button>
    </div>
  );

  return (
    <div className={styles.shell} aria-label={ariaLabel}>
      <div className={[styles.editor, className].filter(Boolean).join(' ')}>
        {toolbarPosition === 'top' ? toolbar : null}
        {isHtml ? (
          <textarea
            className={styles.htmlTextarea}
            aria-label={`${ariaLabel} HTML`}
            value={htmlText}
            onChange={(e) => emitHtml(e.target.value)}
            rows={5}
          />
        ) : (
          <div
            ref={editorRef}
            className={styles.editable}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label={ariaLabel}
            onInput={(e) => emitHtml(e.currentTarget.innerHTML)}
          />
        )}
        {toolbarPosition === 'bottom' ? toolbar : null}
      </div>
    </div>
  );
}
