import { createFileRoute, Link } from '@tanstack/react-router';
import { PageTitle } from '@/components/page-title/page-title';
import BrandMark from '@/components/brand-mark/brand-mark';
import styles from './index.module.css';

export const Route = createFileRoute('/_plain/')({
  component: HomePage,
});

function HomePage() {
  return (
    <section className={styles.hero}>
      <PageTitle />
      <BrandMark size={96} />
      <h1>A.S.P.I.R.E.</h1>
      <p className={styles.lead}>Autonomous Spec / Part Inspection & Recognition</p>
      <p>
        Automated visual inspection that checks every part against its spec. Now in private preview.
      </p>
      <Link to='/demo' className={styles.cta}>
        Request a demo
      </Link>
    </section>
  );
}