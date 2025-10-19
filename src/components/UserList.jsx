import './UserList.css';

export const UserList = ({ users, currentUserId }) => {
  return (
    <div className="user-list">
      <h3 className="user-list-title">Active Users ({users.length})</h3>
      <div className="user-list-items">
        {users.map(user => (
          <div key={user.userId} className="user-item">
            <div
              className="user-color-indicator"
              style={{ backgroundColor: user.color }}
            />
            <span className="user-name">
              {user.name}
              {user.userId === currentUserId && ' (You)'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
