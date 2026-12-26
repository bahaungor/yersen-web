import styles from './footer.module.css';

export const CONTACT = 'crew@greenide.com';

const YEAR = new Date().getFullYear(); // runs once, when the file first loads

// The family footer: same as greenide.com's, so every Greenide app ends the same way. Plus YERSEN's own note
export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p>
        İşaretler etikette yazanı gösterir, sağlık tavsiyesi değildir. Türkiye'de satılan tüm katkı
        maddeleri kullanım için onaylıdır.
      </p>
      <span>© {YEAR} Greenide</span>
      <nav aria-label='Alt bilgi'>
        <a href='https://greenide.com/#products'>Diğer ürünlerimiz</a>
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </nav>
    </footer>
  );
}
