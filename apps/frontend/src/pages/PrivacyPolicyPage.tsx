import { Link } from 'react-router-dom';

import { Card } from '../components/ui/Card';

/**
 * Privacy Policy page with data protection information
 */
export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex space-x-4">
            <Link to="/" className="text-gray-700 hover:text-gray-900">
              Home
            </Link>
            <Link to="/about" className="text-gray-700 hover:text-gray-900">
              About
            </Link>
          </div>
        </div>
      </nav>

      <div className="flex flex-col items-center p-8">
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-700 mb-8 text-center">
          Privacy Policy
        </h1>

        <div className="w-full max-w-4xl space-y-6">
          <Card variant="bordered">
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-700">
                This privacy policy describes how we collect, use, and protect your personal
                information when you use our service.
              </p>
            </div>
          </Card>

          <Card variant="bordered">
            <h2 className="mb-4 text-xl font-semibold text-gray-800">Data Collection</h2>
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-700 mb-3">We collect the following information:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Username and email address</li>
                <li>Profile information (first name, last name)</li>
                <li>Authentication data</li>
                <li>Session information</li>
              </ul>
            </div>
          </Card>

          <Card variant="bordered">
            <h2 className="mb-4 text-xl font-semibold text-gray-800">Data Usage</h2>
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-700 mb-3">Your data is used for:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Account authentication and management</li>
                <li>Providing personalized gaming experience</li>
                <li>Improving our services</li>
                <li>Communication regarding your account</li>
              </ul>
            </div>
          </Card>

          <Card variant="bordered">
            <h2 className="mb-4 text-xl font-semibold text-gray-800">Data Protection</h2>
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-700">
                We implement appropriate security measures to protect your data, including
                encryption, secure authentication, and regular security audits.
              </p>
            </div>
          </Card>

          <Card variant="bordered">
            <h2 className="mb-4 text-xl font-semibold text-gray-800">Your Rights</h2>
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-700 mb-3">You have the right to:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Access your personal data</li>
                <li>Request data correction or deletion</li>
                <li>Export your data</li>
                <li>Withdraw consent at any time</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
