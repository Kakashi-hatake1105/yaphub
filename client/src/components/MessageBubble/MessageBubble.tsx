import React from 'react';
import styles from './MessageBubble.module.css';
import Avatar from '../Avatar/Avatar';
import { Message } from '@/hooks/useChat';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message, isOwn, showAvatar }: MessageBubbleProps) {
  const hasAttachment = message.attachment?.url;
  const isImage = message.attachment?.type === 'image';

  return (
    <div className={`${styles.wrapper} ${isOwn ? styles.own : styles.other}`}>
      {!isOwn && showAvatar && (
        <Avatar
          username={message.sender.username}
          color={message.sender.avatarColor}
          src={message.sender.avatar}
          size="sm"
        />
      )}
      {!isOwn && !showAvatar && <div className={styles.avatarSpacer} />}

      <div className={`${styles.bubbleGroup} ${isOwn ? styles.ownGroup : ''}`}>
        {!isOwn && showAvatar && (
          <span className={styles.senderName}>{message.sender.username}</span>
        )}
        <div className={`${styles.bubble} ${isOwn ? styles.ownBubble : styles.otherBubble}`}>
          {hasAttachment && (
            <div className={styles.attachment}>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={message.attachment.url}
                  alt={message.attachment.name || 'image'}
                  className={styles.attachmentImage}
                  onClick={() => window.open(message.attachment.url, '_blank')}
                />
              ) : (
                <a
                  href={message.attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.fileLink}
                >
                  <span className={styles.fileIcon}>📎</span>
                  <span className={styles.fileName}>{message.attachment.name || 'File'}</span>
                </a>
              )}
            </div>
          )}
          {message.content && <p className={styles.text}>{message.content}</p>}
          <span className={`${styles.time} ${isOwn ? styles.ownTime : ''}`}>
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}
