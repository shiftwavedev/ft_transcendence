import { useState } from 'react';

export type FormMessage = { text: string; isError: boolean } | null;

export function useFormMessage() {
  const [message, setMessage] = useState<FormMessage>(null);
  return {
    message,
    setSuccess: (text: string) => setMessage({ text, isError: false }),
    setError: (text: string) => setMessage({ text, isError: true }),
    clear: () => setMessage(null),
  };
}
