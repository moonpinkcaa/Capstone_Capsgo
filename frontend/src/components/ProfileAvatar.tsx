export default function ProfileAvatar({
  name,
  role,
  photoPath,
  size = 'md',
  className = '',
}: {
  name?: string;
  role?: string;
  photoPath?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-11 w-11',
  };

  if (photoPath) {
    return (
      <img
        src={photoPath}
        alt={name || 'Foto profil'}
        className={`${sizes[size]} shrink-0 rounded-full border-2 border-white/30 object-cover shadow-sm ${className}`}
      />
    );
  }

  const isOperator = role === 'operator';
  const bgStart = isOperator ? '#2563eb' : '#3b82f6';
  const bgEnd = isOperator ? '#1d4ed8' : '#1e40af';

  return (
    <span
      title={name || 'Profil'}
      className={`${sizes[size]} relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 shadow-sm ${className}`}
      style={{ background: `linear-gradient(135deg, ${bgStart}, ${bgEnd})` }}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`avatar-grad-${role || 'user'}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill={`url(#avatar-grad-${role || 'user'})`} />
        <circle cx="32" cy="24" r="11" fill="#eff6ff" />
        <path d="M12 58c0-11 9-18 20-18s20 7 20 18" fill="#dbeafe" />
      </svg>
    </span>
  );
}
