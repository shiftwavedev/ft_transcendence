import { Link } from 'react-router-dom';

import { LoginForm } from '../components/auth/LoginForm';
import { Card } from '../components/ui/Card';

/**
 * Login page with authentication form
 */
export function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back</h1>
          <p className="text-gray-600">Sign in to your account</p>
        </div>

        <Card variant="elevated">
          <LoginForm />

          <div className="mt-4 text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
              Create one
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
