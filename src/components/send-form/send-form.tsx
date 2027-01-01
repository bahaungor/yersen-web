import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { userMessage } from '@/lib/http';
import { Turnstile } from '../turnstile/turnstile';
import styles from './send-form.module.css';

// A form that emails us ("Hata bildir", contact page): your fields + bot check, error, button and thank-you text
export function SendForm({
  send,
  children,
}: {
  send: (form: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const mutation = useMutation({ mutationFn: send });
  const [started, setStarted] = useState(false); // the bot check loads only when someone starts to write
  if (mutation.isSuccess) return <p role='status'>Teşekkürler, mesajın bize ulaştı.</p>;
  return (
    <form
      className={styles.form}
      onFocus={() => setStarted(true)}
      onSubmit={(e) => {
        e.preventDefault(); // Stop browser's own page reload
        mutation.mutate(new FormData(e.currentTarget));
      }}
    >
      {children}
      {/* key: a check works once, so every try gets a new one */}
      {started && <Turnstile key={mutation.submittedAt} />}
      {mutation.error && (
        <p role='alert' className={styles.error}>
          {userMessage(mutation.error, 'Gönderilemedi. Tekrar dene.')}
        </p>
      )}
      <button className='cta' disabled={mutation.isPending}>
        {mutation.isPending ? 'Gönderiliyor…' : 'Gönder'}
      </button>
    </form>
  );
}
