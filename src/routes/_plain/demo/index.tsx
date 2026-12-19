import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { PageTitle } from '@/components/page-title/page-title';
import { userMessage } from '@/lib/http';
import { requestDemo, type DemoRequest } from '@/services/contact';
import styles from './demo.module.css';
import { Turnstile } from '@/components/turnstile/turnstile';

export const Route = createFileRoute('/_plain/demo/')({
  component: DemoPage,
});

function DemoPage() {
  // Bot-check token works once
  // After failed send, new key remounts widget for fresh one
  const [attempt, setAttempt] = useState(0);
  const send = useMutation({
    mutationFn: requestDemo,
    onError: () => setAttempt((a) => a + 1), // fresh Turnstile token for the retry
  });

  return (
    <section className={styles.page}>
      <PageTitle>Request A Demo</PageTitle>
      <h1>Request a demo</h1>
      <p className={styles.lead}>
        Aspire is in private preview. Describe what you would like to inspect, and a reply will
        follow by email.
      </p>

      {send.isSuccess ? (
        <p role='status' className={styles.done}>
          Thanks. Your request has been sent. A reply will go to the email address you entered.
        </p>
      ) : (
        <form
          className={styles.form}
          onSubmit={ (e) => {
            e.preventDefault(); // Stop browser's own page reload
            send.mutate(Object.fromEntries(new FormData(e.currentTarget)) as DemoRequest);
          }}
        >
          <label>
            Name
            <input name='name' autoComplete='name' maxLength={100} required />
          </label>
          <label>
            Work email
            <input name='email' type='email' autoComplete='email' required />
          </label>
          <label>
            <span>
              Company <span className={styles.hint}>(optional)</span>
            </span>
            <input name='company' autoComplete='organization' maxLength={100} />
          </label>
          <label>
            What would you like to inspect?
            <textarea name='message' rows={6} maxLength={5000} required />
          </label>
          {/* Place Turnstile Right Above Error Message & Button */}
          <Turnstile key={attempt} />
          {send.error && (
            <p role='alert' className={styles.error}>
              {userMessage(send.error, "Couldn't send your request. Please try again.")}
            </p>
          )}
          <button className={styles.cta} disabled={send.isPending}>
            {send.isPending ? 'Sending…' : 'Send request'}
          </button>
        </form>
      )}
    </section>
  );
}
