export function SignedInAccount({
  name,
  email,
}: {
  name?: string | null;
  email: string;
}) {
  const displayName = name?.trim();

  return (
    <div className="min-w-0">
      <p className="text-xs opacity-80">Signed in as</p>
      {displayName && (
        <p className="text-sm font-semibold wrap-anywhere">{displayName}</p>
      )}
      <p className="text-xs leading-relaxed opacity-90 wrap-anywhere">
        {email}
      </p>
    </div>
  );
}
