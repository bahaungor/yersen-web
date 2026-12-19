import styles from './footer.module.css';

export const CONTACT = 'crew@greenide.com';

const YEAR = new Date().getFullYear(); // runs once, when the file first loads

// The family footer: same as greenide.com's, so every Greenide app ends the same way.
export default function Footer() {
  return (
    <footer className={styles.footer}>
      <span>© {YEAR} Greenide</span>
      <nav aria-label='Footer'>
        <a href='https://greenide.com/#products'>All products</a>
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </nav>
    </footer>
  );
}