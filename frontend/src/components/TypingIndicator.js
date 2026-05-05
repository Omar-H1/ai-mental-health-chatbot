import React from 'react';

function TypingIndicator() {
  return (
    <div className="message bot typing-indicator">
      <div className="typing-dots">
        <span className="dot"></span>
        <span className="dot"></span>
        <span className="dot"></span>
      </div>
    </div>
  );
}

export default TypingIndicator;
