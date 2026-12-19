import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { setUser } from '@/lib/auth';
import { userMessage } from '@/lib/http';
import { checkLoginCode, sendLoginCode, verifyLoginCode } from '@/services/auth';
import { PageTitle } from '@/components/page-title/page-title';
import Loading from '@/components/loading/loading';
import styles from './login.module.css';

// Where to go after login, saved so email's "Sign in" button (new tab) knows it
const REDIRECT_KEY = 'loginRedirect';
// Email this browser asked a code for. Link opened elsewhere → show code (like Claude)
const EMAIL_KEY = 'loginEmail';

// routes/_plain/login/index.tsx → /login.
// Step #1: email. Step #2: code from email (or the email's "Sign in" button)
export const Route = createFileRoute('/_plain/login/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (
    search: Record<string, unknown>,
  ): { redirect?: string; email?: string; code?: string } => {
    // Page to redirect after login (e.g /login?redirect=/vehicle/A1)
    const to = search.redirect;
    // Only accept page of THIS site (e.g "/vehicle/A1"), never "//x.com" or "https://x.com"
    const safe = typeof to === 'string' && to.startsWith('/') && !to.startsWith('//');
    // From the email's "Sign in" button: /login?email=…&code=123456
    const email = typeof search.email === 'string' ? search.email : undefined;
    // String(): TanStack turns "123456" in number 123456 but leaves "064644" text
    const code = /^\d{6}$/.test(String(search.code ?? '')) ? String(search.code) : undefined;
    // Always return key or TanStack keeps raw, unchecked value from the URL
    return { redirect: safe ? to : undefined, email, code };
  },
  component: LoginPage,
});

function LoginPage() {
  const { redirect, email: linkEmail, code: linkCode } = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null); // set = code was sent

  // Opened from email's button. Kept here because we wipe it from the URL. null = normal login
  const [link, setLink] = useState(() =>
    linkEmail && linkCode ? { email: linkEmail, code: linkCode } : null,
  );

  // Same browser that asked for the code → log in now. Other device → show the code
  const [sameBrowser] = useState(
    () =>
      link !== null && localStorage.getItem(EMAIL_KEY)?.toLowerCase() === link.email.toLowerCase(),
  );

  const [showCode, setShowCode] = useState(link !== null && !sameBrowser);
  const [copied, setCopied] = useState(false);

  // Other device: is the link's code still unused? Re-checks when you come back to this tab
  const check = useQuery({
    queryKey: ['loginCode', link],
    queryFn: () => checkLoginCode(link!).then(() => true), // useQuery needs non-undefined data
    enabled: showCode,
    retry: false,
    // re-check on tab focus only while the code is still good: an expired check counts as a wrong guess
    refetchOnWindowFocus: (q) => q.state.status === 'success',
  });

  const send = useMutation({
    mutationFn: sendLoginCode,
    onSuccess: (_, sentTo) => {
      setEmail(sentTo);
      localStorage.setItem(EMAIL_KEY, sentTo);
      // remember the page you were going to (or forget an old one)
      if (redirect) localStorage.setItem(REDIRECT_KEY, redirect);
      else localStorage.removeItem(REDIRECT_KEY);
    },
  });

  const verify = useMutation({
    mutationFn: verifyLoginCode,
    onSuccess: (user) => {
      setUser(user); // remember who is logged in
      // Page from this tab's URL OR the one saved when code was sent OR home
      const saved = localStorage.getItem(REDIRECT_KEY);
      localStorage.removeItem(REDIRECT_KEY);
      localStorage.removeItem(EMAIL_KEY);
      router.history.push(redirect ?? saved ?? '/');
    },
  });

  const error = send.error ?? verify.error;

  // Log in with the link's code. If it fails → "This link has expired"
  const signInHere = () => {
    if (!link) return;
    setShowCode(false);
    verify.mutate(link);
  };

  // Leave the link behind → normal login (step 1: email)
  const backToLogin = () => {
    setLink(null);
    setShowCode(false);
    setEmail(null);
    verify.reset();
  };

  const usedLink = useRef(false); // Prevent React dev mode running effect twice
  useEffect(() => {
    if (usedLink.current || !link) return;
    usedLink.current = true;
    // hide the code from the address bar
    navigate({ search: (s) => ({ redirect: s.redirect }), replace: true });
    if (sameBrowser) verify.mutate(link);
  }, [link, sameBrowser, navigate, verify]);

  // Link's code already used, replaced by a newer one, or older than 10 minutes
  if (link && (check.isError || verify.isError)) {
    return (
      <div className={styles.main}>
        <PageTitle>Login</PageTitle>
        <h1>This link has expired</h1>
        <div className={styles.form}>
          <p>Each link works once, for 10 minutes. Log in again to get a new one.</p>
          <button type='button' onClick={backToLogin}>
            Back to login
          </button>
        </div>
      </div>
    );
  }

  // Link opened on another device: show the code to type where they started
  if (showCode && link) {
    if (check.isPending) return <Loading />;
    return (
      <div className={styles.main}>
        <PageTitle>Login</PageTitle>
        <h1>Use this code to continue</h1>
        {/* div, not form: nothing to submit, just reuses the box + button styles */}
        <div className={styles.form}>
          <p>Enter it where you first tried to sign in.</p>
          <p className={styles.code}>{link.code}</p>
          <button
            type='button'
            aria-live='polite' // screen readers hear "Copied"
            onClick={async () => {
              await navigator.clipboard.writeText(link.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? 'Copied ✓' : 'Copy code'}
          </button>
          <button type='button' onClick={signInHere}>
            Sign in here instead
          </button>
        </div>
      </div>
    );
  }

  // Checking the link's code (same browser, or "Sign in here instead")
  if (link) return <Loading />;
  
  return (
    <div className={styles.main}>
      <PageTitle>Login</PageTitle>
      <h1>Login</h1>
      {email === null ? (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault(); // Stop browser's own page reload
            send.mutate(String(new FormData(e.currentTarget).get('email')));
          }}
        >
          <input name='email' type='email' autoComplete='username' aria-label='Email' required />
          <button disabled={send.isPending}>Email me a code</button>
        </form>
      ) : (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault(); // Stop browser's own page reload
            verify.mutate({ email, code: String(new FormData(e.currentTarget).get('code')) });
          }}
        >
          <p role='status'>We sent a 6-digit code to {email}. It works for 10 minutes.</p>
          {/* one-time-code: phones offer code from email on keyboard */}
          <input
            name='code'
            inputMode='numeric'
            autoComplete='one-time-code'
            aria-label='Code'
            pattern='\d{6}'
            maxLength={6}
            required
            autoFocus
          />
          <button disabled={verify.isPending}>Log in</button>
          <button type='button' disabled={send.isPending} onClick={() => send.mutate(email)}>
            Send a new code
          </button>
          {/* reset(): no error left over from the previous email */}
          <button
            type='button'
            onClick={() => {
              setEmail(null);
              verify.reset();
              send.reset();
            }}
          >
            Use a different email
          </button>
        </form>
      )}
      {error && (
        <p role='alert' className={styles.error}>
          {userMessage(error, 'Something went wrong. Try again.')}
        </p>
      )}
    </div>
  );
}
