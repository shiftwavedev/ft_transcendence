import { Link } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';

/**
 * Home page with welcome message and navigation
 */
export function HomePage() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">ft_transcendence</h1>
          <p className="text-xl text-gray-600">Welcome to the ultimate gaming experience</p>
        </div>

        {isAuthenticated ? (
          <Card variant="elevated" className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Welcome back, {user?.username}!
            </h2>
            <p className="text-gray-600 mb-6">Ready to play?</p>
            <div className="space-x-4">
              <Button variant="primary">Start Game</Button>
              <Button variant="secondary" onClick={() => logout()}>
                Logout
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">New Player?</h2>
              <p className="text-gray-600 mb-6">Create an account to start playing</p>
              <Link to="/register">
                <Button variant="primary" fullWidth>
                  Create Account
                </Button>
              </Link>
            </Card>

            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Returning Player?</h2>
              <p className="text-gray-600 mb-6">Sign in to continue your journey</p>
              <Link to="/login">
                <Button variant="secondary" fullWidth>
                  Sign In
                </Button>
              </Link>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
