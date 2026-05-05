import React from 'react';

function CrisisAlert({ crisisInfo, onClose }) {
  return (
    <div className="crisis-alert-overlay">
      <div className="crisis-alert">
        <div className="crisis-alert-header">
          <h2>🚨 Crisis Support Resources</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        <div className="crisis-alert-content">
          <p className="crisis-message">
            Your safety is the top priority. Please reach out to a crisis professional immediately.
          </p>

          <div className="emergency-contacts">
            <h3>📞 Immediate Help Available 24/7:</h3>
            <div className="contact-item">
              <strong>Suicide & Crisis Lifeline (US):</strong>
              <a href="tel:988" className="crisis-link">Call or Text 988</a>
            </div>
            <div className="contact-item">
              <strong>Crisis Text Line:</strong>
              <a href="sms:741741" className="crisis-link">Text HOME to 741741</a>
            </div>
            <div className="contact-item">
              <strong>Emergency Services:</strong>
              <a href="tel:911" className="crisis-link">Call 911</a>
            </div>
            <div className="contact-item">
              <strong>International:</strong>
              <a 
                href="https://www.iasp.info/resources/Crisis_Centres/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="crisis-link"
              >
                Find Your Country's Hotline
              </a>
            </div>
          </div>

          <div className="crisis-note">
            <p>
              💙 You are not alone. These trained professionals are available right now 
              and want to help. Your life matters.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CrisisAlert;
