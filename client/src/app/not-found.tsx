import Link from 'next/link';
import styles from './not-found.module.css';
import { MessageSquare } from 'lucide-react';

export default function NotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.icon}>
          <MessageSquare size={40} color="var(--accent)" />
        </div>
        <h1 className={styles.code}>404</h1>
        <h2 className={styles.title}>Room not found</h2>
        <p className={styles.desc}>
          This page doesn&apos;t exist, or the room you&apos;re looking for has been closed.
        </p>
        <Link href="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
