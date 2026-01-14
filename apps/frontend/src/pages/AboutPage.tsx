import { Card } from '../components/ui/Card';

/**
 * About page with project information
 */
export function AboutPage() {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">About ft_transcendence</h1>
      <Card className="mb-8 max-w-2xl">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">ft_transcendence</h2>
        <p className="text-center text-lg text-gray-700">
          A modern web application built with React, TypeScript, and TailwindCSS. This project
          demonstrates best practices in frontend development with state management, routing, and
          form validation.
        </p>
      </Card>
    </div>
  );
}
