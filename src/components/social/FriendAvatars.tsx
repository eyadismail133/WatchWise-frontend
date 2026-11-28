import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { namesSummary, type SocialUser } from "../../hooks/useFriends";

interface FriendAvatarsProps {
  users: SocialUser[];
  max?: number;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const sizes = {
  xs: "h-5 w-5 text-[9px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-sm",
};

/** Overlapping avatar stack with an accessible "Rana and 2 others" label. */
export function FriendAvatars({ users, max = 3, size = "xs", className = "" }: FriendAvatarsProps) {
  if (users.length === 0) return null;
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;

  return (
    <div className={`flex items-center ${className}`} role="img" aria-label={namesSummary(users)}>
      <div className="flex -space-x-1.5">
        {shown.map((u) => (
          <Avatar key={u.id} className={`${sizes[size]} ring-2 ring-black/80`}>
            <AvatarImage src={u.image ?? u.avatar ?? undefined} alt="" className="object-cover" />
            <AvatarFallback className="bg-[#d4a843]/30 font-semibold text-[#e8c866]">
              {(u.name || u.username || "?").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ))}
      </div>
      {extra > 0 && <span className="ml-1 text-[10px] font-semibold text-white/85">+{extra}</span>}
    </div>
  );
}
