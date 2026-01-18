import { useState } from 'react';

/**
 * Test user data for development
 */
interface TestUser {
  username: string;
  password: string;
  email?: string;
  firstname?: string;
  lastname?: string;
}

const TEST_USERS: TestUser[] = [
  {
    username: 'alice',
    password: 'AliceSecure123!',
    email: 'alice@test.com',
    firstname: 'Alice',
    lastname: 'Anderson',
  },
  {
    username: 'bob',
    password: 'BobSecure123!',
    email: 'bob@test.com',
    firstname: 'Bob',
    lastname: 'Brown',
  },
  {
    username: 'charlie',
    password: 'CharlieSecure123!',
    email: 'charlie@test.com',
    firstname: 'Charlie',
    lastname: 'Chen',
  },
  {
    username: 'diana',
    password: 'DianaSecure123!',
    email: 'diana@test.com',
    firstname: 'Diana',
    lastname: 'Davis',
  },
  {
    username: 'admin',
    password: 'AdminSecure123!',
    email: 'admin@test.com',
    firstname: 'Admin',
    lastname: 'Root',
  },
];

/**
 * Props for DevUserSelector component
 */
interface DevUserSelectorProps {
  /** Callback when user is selected */
  onSelectUser: (user: TestUser) => void;
  /** Whether the component should be disabled */
  disabled?: boolean;
}

/**
 * @brief Development-only component to quickly fill forms with test users
 *
 * Displays a dropdown list of predefined test users that can be selected
 * to auto-fill authentication forms. Only visible in development mode.
 *
 * @param onSelectUser Callback function called when a user is selected
 * @param disabled Whether the selector should be disabled
 *
 * @returns JSX element or null if not in development mode
 *
 * @security Only renders in development mode (import.meta.env.DEV)
 * @since Phase 2 - Authentication
 *
 * @example
 * ```tsx
 * <DevUserSelector
 *   onSelectUser={(user) => setFormData({
 *     username: user.username,
 *     password: user.password
 *   })}
 *   disabled={isLoading}
 * />
 * ```
 */
export function DevUserSelector({ onSelectUser, disabled = false }: DevUserSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Only render in development mode
  if (!import.meta.env.DEV) {
    return null;
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full px-3 py-2 text-xs bg-yellow-50 border border-yellow-300 text-yellow-800 rounded-md hover:bg-yellow-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between"
      >
        <span className="flex items-center gap-2">
          <span className="font-semibold">Dev: Quick Fill</span>
        </span>
        <span className="text-yellow-600">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-yellow-300 rounded-md shadow-lg z-50 max-h-64 overflow-y-auto">
          <div className="p-2 bg-yellow-50 border-b border-yellow-200">
            <p className="text-xs text-yellow-800 font-medium">Test Users (Dev Only)</p>
          </div>
          <ul className="divide-y divide-gray-100">
            {TEST_USERS.map((user) => (
              <li key={user.username}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectUser(user);
                    setIsOpen(false);
                  }}
                  disabled={disabled}
                  className="w-full px-3 py-2 text-left hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{user.username}</div>
                      {user.email && (
                        <div className="text-xs text-gray-500 mt-0.5">{user.email}</div>
                      )}
                    </div>
                    <div className="text-xs font-mono text-gray-400 ml-2">
                      {user.password.substring(0, 8)}...
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
