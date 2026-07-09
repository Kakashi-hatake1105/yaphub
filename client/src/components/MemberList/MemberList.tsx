import React from 'react';
import styles from './MemberList.module.css';
import Avatar from '../Avatar/Avatar';
import { Member } from '@/hooks/useChat';

interface MemberListProps {
  members: Member[];
  currentUserId: string;
}

export default function MemberList({ members, currentUserId }: MemberListProps) {
  // Deduplicate by userId
  const unique = members.filter(
    (m, i, arr) => arr.findIndex((x) => x.userId === m.userId) === i
  );

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Members</span>
        <span className={styles.count}>{unique.length} online</span>
      </div>
      <div className={styles.list}>
        {unique.map((member) => (
          <div key={member.userId} className={styles.member}>
            <Avatar
              username={member.username}
              color={member.avatarColor}
              src={member.avatar}
              size="sm"
              online
            />
            <div className={styles.info}>
              <span className={styles.name}>
                {member.username}
                {member.userId === currentUserId && (
                  <span className={styles.you}> (you)</span>
                )}
              </span>
              <span className={styles.status}>Online</span>
            </div>
          </div>
        ))}
        {unique.length === 0 && (
          <div className={styles.empty}>No members yet</div>
        )}
      </div>
    </div>
  );
}
