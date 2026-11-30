import { useState } from "react";
import { profilePath } from "../lib/profile";
import { Link, useNavigate } from "react-router";
import { BookmarkPlus, Inbox, LogOut, SearchIcon, User, UserCircle, Users } from "lucide-react";
import { Input } from "./ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useDebounce } from "../hooks/useDebounce";
import { trpc } from "../providers/trpcClient";
import type { UserCardUser } from "./UserCard";

export interface UserMenuProps {
  avatarSrc: string;
  displayName: string;
  username?: string | null;
  userId?: number;
  onLogout: () => void;
}

/** Signed-in account menu. Loaded lazily by the Navbar: Radix menu, popper and
 * focus code stay out of the startup bundle (signed-out visitors never load it). */
export default function UserMenu({ avatarSrc, displayName, username, userId, onLogout }: UserMenuProps) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const debouncedSearch = useDebounce(userSearch, 300);
  const logout = onLogout;

  const { data: searchResults } = trpc.user.searchUsers.useQuery(
    { q: debouncedSearch, limit: 5 },
    { enabled: debouncedSearch.length >= 1 },
  );

  const openProfile = (path: string) => {
    setDropdownOpen(false);
    setUserSearch("");
    navigate(path);
  };

  return (
          <DropdownMenu
            open={dropdownOpen}
            onOpenChange={(open) => {
              setDropdownOpen(open);
              if (!open) setUserSearch("");
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-white/5"
              >
                <Avatar className="h-8 w-8 ring-2 ring-[#d4a843]/30">
                  <AvatarImage src={avatarSrc} alt={displayName} className="object-cover" />
                  <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">
                  {displayName}
                </span>
              </button>
            </DropdownMenuTrigger>
    
            <DropdownMenuContent
              align="end"
              className="w-64 p-0"
              onInteractOutside={() => setDropdownOpen(false)}
            >
              <div
                className="flex cursor-pointer items-center gap-3 rounded-t-md px-3 py-3 hover:bg-muted/50"
                onClick={() => openProfile(userId != null ? profilePath({ id: userId, username }) : "/settings/profile")}
              >
                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarImage src={avatarSrc} alt={displayName} className="object-cover" />
                  <AvatarFallback className="bg-[#d4a843]/20 text-sm font-bold text-[#d4a843]">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{displayName}</p>
                  {username ? (
                    <p className="truncate text-xs text-muted-foreground">@{username}</p>
                  ) : (
                    <p className="text-xs text-[#d4a843]">Set a username →</p>
                  )}
                </div>
                <User className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
    
              <DropdownMenuSeparator className="my-0" />
    
              <div className="space-y-1 px-2 py-2">
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Find users..."
                    aria-label="Find users"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="h-8 border-border/50 bg-muted/30 pl-8 text-sm focus-visible:ring-[#d4a843]/30"
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
    
                {debouncedSearch.length >= 1 && (
                  <div className="max-h-48 space-y-0.5 overflow-y-auto">
                    {searchResults?.items && searchResults.items.length > 0 ? (
                      searchResults.items.map((u: UserCardUser) => (
                        <button
                          key={u.id}
                          type="button"
                          className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/50"
                          onClick={() => openProfile(profilePath(u))}
                        >
                          <Avatar className="h-7 w-7 shrink-0">
                            <AvatarImage src={u.image ?? u.avatar ?? ""} alt={u.name} className="object-cover" />
                            <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">
                              {u.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{u.name}</p>
                            {u.username && (
                              <p className="truncate text-xs text-muted-foreground">@{u.username}</p>
                            )}
                          </div>
                        </button>
                      ))
                    ) : (
                      <p className="py-2 text-center text-xs text-muted-foreground">No users found</p>
                    )}
                  </div>
                )}
              </div>
    
              <DropdownMenuSeparator className="my-0" />
    
              <div className="p-1">
                <DropdownMenuItem asChild>
                  <Link to="/users">
                    <Users className="mr-2 h-4 w-4" />
                    Find people
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/inbox">
                    <Inbox className="mr-2 h-4 w-4" />
                    Inbox
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/taste">
                    <UserCircle className="mr-2 h-4 w-4" />
                    Taste Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/watchlist">
                    <BookmarkPlus className="mr-2 h-4 w-4" />
                    Watchlist
                  </Link>
                </DropdownMenuItem>
              </div>
    
              <DropdownMenuSeparator className="my-0" />
    
              <div className="p-1">
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:text-destructive"
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
  );
}

