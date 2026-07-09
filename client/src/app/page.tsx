'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import styles from './page.module.css';
import { MessageSquare, Zap, Users, Lock } from 'lucide-react';

function LandingContent() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  if (loading || user) return <div className={styles.loadingScreen}><div className="spinner" /></div>;

  return (
    <main className={styles.main}>
      {/* Background decoration */}
      <div className={styles.bgDecor} aria-hidden />

      {/* Nav */}
      <nav className={styles.nav}>
        <div className={styles.logo}>
          <MessageSquare size={22} color="var(--accent)" />
          <span>YapHub</span>
        </div>
        <div className={styles.navLinks}>
          <Link href="/auth/login" className="btn btn-ghost btn-sm">Sign In</Link>
          <Link href="/auth/register" className="btn btn-primary btn-sm">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.badge}>
          <span className={styles.badgeDot} />
          Real-time messaging
        </div>
        <h1 className={styles.heading}>
          Chat rooms that<br />
          <span className={styles.accent}>just work.</span>
        </h1>
        <p className={styles.subheading}>
          Create a room, share the code, start talking.<br />
          No fluff. No noise. Just chat.
        </p>
        <div className={styles.ctas}>
          <Link href="/auth/register" className="btn btn-primary btn-lg">
            Create a Room →
          </Link>
          <Link href="/auth/login" className="btn btn-outline btn-lg">
            Join a Room
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className={styles.features}>
        {[
          { icon: <Zap size={20} />, title: 'Instant', desc: 'Real-time with Socket.IO — zero delay messaging.' },
          { icon: <Users size={20} />, title: 'Room-Based', desc: 'Create or join rooms using a simple 8-character code.' },
          { icon: <Lock size={20} />, title: 'Secure', desc: 'Passwords hashed with bcrypt. JWT-protected routes.' },
          { icon: <MessageSquare size={20} />, title: 'Rich', desc: 'Emojis, images, files, typing indicators & more.' },
        ].map((f) => (
          <div key={f.title} className={styles.featureCard}>
            <div className={styles.featureIcon}>{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <LandingContent />
    </AuthProvider>
  );
}
