import { useRef, useEffect } from 'react';
import './Editor.css';

export const Editor = ({ content, onChange, onCursorMove, disabled }) => {
  const textareaRef = useRef(null);

  const handleChange = (e) => {
    const newContent = e.target.value;
    const cursorPosition = e.target.selectionStart;
    onChange(newContent, cursorPosition);
  };

  const handleSelect = () => {
    if (textareaRef.current) {
      const cursorPosition = textareaRef.current.selectionStart;
      onCursorMove(cursorPosition);
    }
  };

  // Focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="editor-container">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={content}
        onChange={handleChange}
        onSelect={handleSelect}
        onKeyUp={handleSelect}
        onClick={handleSelect}
        disabled={disabled}
        placeholder="Start typing... Your changes will be synced in real-time!"
        spellCheck="false"
      />
    </div>
  );
};
