import React from 'react';
import styles from './TypingIndicator.module.css';

interface TypingIndicatorProps {
  users: Set<string>;
}

export default function TypingIndicator({ users }: TypingIndicatorProps) {
  if (users.size === 0) return null;

  const names = Array.from(users);
  let label = '';
  if (names.length === 1) label = `${names[0]} is typing`;
  else if (names.length === 2) label = `${names[0]} and ${names[1]} are typing`;
  else label = `${names.length} people are typing`;

  return (
    <div className={styles.wrapper}>
      <div className={styles.dots}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
