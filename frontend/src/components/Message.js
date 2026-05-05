import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

function Message({ message }) {
  const [feedback, setFeedback] = useState(null); // 'positive' | 'negative'
  const [feedbackSent, setFeedbackSent] = useState(false);

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleFeedback = async (rating) => {
    if (feedbackSent) return;
    setFeedback(rating);
    setFeedbackSent(true);

    try {
      await axios.post(`${API_URL}/chat/feedback`, {
        messageId: message.id,
        rating
      });
    } catch (error) {
      // Silently fail - feedback is non-critical
    }
  };

  return (
    <div
      className={`message ${message.role} ${message.error ? 'error' : ''} ${message.crisis ? 'crisis-message' : ''}`}
      role="article"
      aria-label={`${message.role === 'user' ? 'You' : 'Assistant'} said`}
    >
      {/* Avatar */}
      <div className="message-avatar" aria-hidden="true">
        {message.role === 'user' ? '👤' : '💙'}
      </div>

      <div className="message-body">
        {/* Message content with markdown rendering */}
        <div className="message-content">
          {message.role === 'assistant' ? (
            <ReactMarkdown
              components={{
                // Open links in new tab
                a: ({ node, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
                // Style paragraphs
                p: ({ node, ...props }) => <p className="md-paragraph" {...props} />,
                // Style lists
                ul: ({ node, ...props }) => <ul className="md-list" {...props} />,
                li: ({ node, ...props }) => <li className="md-list-item" {...props} />,
                // Style strong
                strong: ({ node, ...props }) => <strong className="md-strong" {...props} />
              }}
            >
              {message.content}
            </ReactMarkdown>
          ) : (
            <p>{message.content}</p>
          )}
        </div>

        {/* Coping Strategies */}
        {message.copingStrategies && message.copingStrategies.length > 0 && (
          <div className="coping-strategies" role="complementary" aria-label="Coping strategies">
            <h4>💡 Strategies that might help:</h4>
            <ul>
              {message.copingStrategies.map((strategy, index) => (
                <li key={index}>{strategy}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Encouragement */}
        {message.encouragement && (
          <div className="encouragement" role="note">
            ✨ {message.encouragement}
          </div>
        )}

        {/* Crisis Warning */}
        {message.crisis && (
          <div className="crisis-badge" role="alert" aria-live="assertive">
            🚨 Crisis Support Available — Please reach out for immediate help
          </div>
        )}

        {/* Message footer: time + feedback */}
        <div className="message-footer">
          <time className="message-time" dateTime={message.timestamp}>
            {formatTime(message.timestamp)}
          </time>

          {/* Feedback buttons — only for assistant messages, not crisis */}
          {message.role === 'assistant' && !message.crisis && !message.error && (
            <div className="message-feedback" aria-label="Was this response helpful?">
              {!feedbackSent ? (
                <>
                  <span className="feedback-label">Helpful?</span>
                  <button
                    className={`feedback-btn ${feedback === 'positive' ? 'active-positive' : ''}`}
                    onClick={() => handleFeedback('positive')}
                    aria-label="This response was helpful"
                    title="Helpful"
                  >
                    👍
                  </button>
                  <button
                    className={`feedback-btn ${feedback === 'negative' ? 'active-negative' : ''}`}
                    onClick={() => handleFeedback('negative')}
                    aria-label="This response was not helpful"
                    title="Not helpful"
                  >
                    👎
                  </button>
                </>
              ) : (
                <span className="feedback-thanks">
                  {feedback === 'positive' ? '👍 Thanks!' : '👎 Thanks for the feedback'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Message;
