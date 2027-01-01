import { createFileRoute } from '@tanstack/react-router';
import Header, { Back } from '@/components/header/header';
import { PageTitle } from '@/components/page-title/page-title';
import { SendForm } from '@/components/send-form/send-form';
import { CONTACT, sendMessage } from '@/services/contact';
import styles from './iletisim.module.css';

// URL /iletisim : write to us (link in the footer)
export const Route = createFileRoute('/_plain/iletisim/')({
  component: ContactPage,
});

function ContactPage() {
  return (
    <section className='page'>
      <PageTitle>İletişim</PageTitle>
      <Header>
        <Back />
      </Header>
      <h1 className={styles.title}>Bize yaz</h1>
      <p className='lead'>
        Soru, öneri veya düzeltme. Dilersen doğrudan <a href={`mailto:${CONTACT}`}>{CONTACT}</a>{' '}
        adresine yaz.
      </p>
      <div className={styles.card}>
        <SendForm send={sendMessage}>
          <label>
            Adın
            <input name='name' autoComplete='name' maxLength={100} required />
          </label>
          <label>
            E-posta adresin
            <input name='email' type='email' autoComplete='email' required />
          </label>
          <label>
            Mesajın
            <textarea name='message' rows={5} maxLength={5000} required />
          </label>
          <small className={styles.note}>
            Adını ve e-posta adresini yalnızca sana cevap vermek için kullanırız.
          </small>
        </SendForm>
      </div>
    </section>
  );
}
