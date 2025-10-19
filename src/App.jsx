import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useDocument } from './hooks/useDocument';
import { Editor } from './components/Editor';
import { UserList } from './components/UserList';
import { ConnectionStatus } from './components/ConnectionStatus';
import './App.css';

function App() {
  const [userName, setUserName] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const [documentId] = useState('doc-1'); // For now, use a single document

  const { socket, isConnected, userInfo } = useSocket();
  const { content, users, isLoading, updateContent, updateCursor } = useDocument(
    socket,
    hasJoined ? documentId : null,
    userName
  );

  const handleJoin = (e) => {
    e.preventDefault();
    if (userName.trim()) {
      setHasJoined(true);
    }
  };

  // Show join screen if not joined
  if (!hasJoined) {
    return (
      <div className="join-screen">
        <div className="join-card">
          <h1>Collaborative Document Editor</h1>
          <p>Enter your name to start editing</p>
          <form onSubmit={handleJoin}>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Your name"
              className="name-input"
              autoFocus
            />
            <button type="submit" className="join-button">
              Join Document
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <ConnectionStatus isConnected={isConnected} />
      <div className="app-content">
        <div className="editor-section">
          {isLoading ? (
            <div className="loading">Loading document...</div>
          ) : (
            <Editor
              content={content}
              onChange={updateContent}
              onCursorMove={updateCursor}
              disabled={!isConnected}
            />
          )}
        </div>
        <UserList users={users} currentUserId={userInfo?.userId} />
      </div>
    </div>
  );
}

export default App;
