export function UserAvatar({ name, size = "md" }: { name?: string; size?: "sm" | "md" | "lg" }) {
  const initials = getInitials(name);
  const sizes = {
    sm: "size-10 text-sm rounded-2xl",
    md: "size-12 text-base rounded-2xl",
    lg: "size-16 text-xl rounded-3xl",
  };

  return (
    <div aria-hidden="true" className={`grid shrink-0 place-items-center bg-gradient-to-br from-emerald-400 to-emerald-600 font-black text-white shadow-glow ${sizes[size]}`}>
      {initials}
    </div>
  );
}

function getInitials(name?: string) {
  if (!name?.trim()) return "MP";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase()).join("");
}
