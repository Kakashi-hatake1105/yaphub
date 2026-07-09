import React from 'react';
import styles from './Avatar.module.css';

interface AvatarProps {
  username: string;
  color: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
}

export default function Avatar({ username, color, src, size = 'md', online = false }: AvatarProps) {
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <div
      className={`${styles.avatar} ${styles[size]} ${online ? styles.online : ''}`}
      style={{ backgroundColor: color + '33', color }}
      title={username}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={username} className={styles.img} />
      ) : (
        <span>{initials}</span>
      )}
      {online && <span className={styles.dot} />}
    </div>
  );
}
