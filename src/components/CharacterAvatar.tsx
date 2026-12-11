import { useState } from 'react';
import { User } from 'lucide-react';
import { CHARACTER_AVATARS, type CharacterAvatarInfo } from '../data/avatars';

interface CharacterAvatarProps {
  characterId: CharacterAvatarInfo['id'];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CharacterAvatar({
  characterId,
  size = 'md',
  className = '',
}: CharacterAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const info = CHARACTER_AVATARS[characterId];

  const sizeClasses = {
    sm: 'w-9 h-9 rounded-lg',
    md: 'w-12 h-12 rounded-xl',
    lg: 'w-16 h-16 rounded-xl',
  }[size];

  if (imgError) {
    return (
      <div
        className={`${sizeClasses} ${info.accentBg} ${info.accentText} border border-slate-200 flex items-center justify-center shrink-0 ${className}`}
        aria-label={info.alt}
      >
        <User className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} overflow-hidden border border-slate-200 bg-slate-100 shrink-0 ${className}`}
    >
      <img
        src={info.src}
        alt={info.alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}
