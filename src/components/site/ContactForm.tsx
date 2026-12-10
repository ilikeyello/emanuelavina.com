'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

export function ContactForm() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    church: '',
    message: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('idle');

    startTransition(async () => {
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error('Failed to send message');
        }

        setStatus('success');
        setFormData({ name: '', email: '', church: '', message: '' });
      } catch (error) {
        console.error(error);
        setStatus('error');
      }
    });
  };

  if (status === 'success') {
    return (
      <div className="text-center space-y-4 p-8">
        <h3 className="text-2xl font-bold">Message sent</h3>
        <p className="text-[color:var(--muted-foreground)]">Your message has been sent. I’ll get back to you soon.</p>
      </div>
    );
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm font-semibold text-[color:var(--foreground)]">
          Full name
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="field"
            placeholder="Full name"
            disabled={isPending}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[color:var(--foreground)]">
          Email
          <input
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            className="field"
            placeholder="you@example.com"
            disabled={isPending}
          />
        </label>
      </div>

      <label className="flex flex-col gap-2 text-sm font-semibold text-[color:var(--foreground)]">
        Church or organization (optional)
        <input
          type="text"
          name="church"
          value={formData.church}
          onChange={handleChange}
          className="field"
          placeholder="Name and city"
          disabled={isPending}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm font-semibold text-[color:var(--foreground)]">
        Message
        <textarea
          name="message"
          required
          rows={5}
          value={formData.message}
          onChange={handleChange}
          className="field"
          placeholder="What’s on your mind?"
          disabled={isPending}
        />
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-solid min-w-[150px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Sending...' : 'Send message'}
        </button>
        <Link
          href="mailto:contact@emanuelavina.com"
          className="text-sm font-semibold underline decoration-black/20 underline-offset-4 hover:decoration-[color:var(--primary)]"
        >
          or email directly
        </Link>
      </div>
      {status === 'error' && (
        <p className="text-sm text-[color:var(--destructive)]">Failed to send message. Please try again or email directly.</p>
      )}
    </form>
  );
}
