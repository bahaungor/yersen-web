import type { InputHTMLAttributes, ReactNode } from 'react';
import styles from './switch.module.css';

// On/off switch: a real checkbox (keyboard and screen readers work as usual), drawn as a switch.
// The whole row is the label, so tapping the text toggles it too
export function Switch({ children, className, ...input }: { children: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`${styles.row} ${className ?? ''}`}>
      <span className={styles.text}>{children}</span>
      <input type='checkbox' role='switch' className={styles.switch} {...input} />
    </label>
  );
}
