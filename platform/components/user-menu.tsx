'use client'

import { useRouter } from 'next/navigation'
import { ChevronDown, KeyRound, LogOut, ShieldCheck, User } from 'lucide-react'
import { signOut } from '@/lib/auth-client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function UserMenu({ name, email, isAdmin }: { name: string; email: string; isAdmin: boolean }) {
  const router = useRouter()
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="账户菜单"
        className="inline-flex h-8 items-center gap-2 border border-border pl-1 pr-2 text-text-muted transition-colors hover:border-border-strong hover:text-text"
      >
        <span className="flex h-6 w-6 items-center justify-center bg-text font-mono text-[11px] font-medium text-bg">
          {initial}
        </span>
        <span className="hidden max-w-[120px] truncate text-[13px] md:inline">{name}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate text-[13px] font-medium text-text">{name}</span>
            <span className="truncate font-mono text-[11px] text-text-dim">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/me')}>
          <User />
          个人空间
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/me?tab=api')}>
          <KeyRound />
          API Key
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem onClick={() => router.push('/admin')}>
            <ShieldCheck />
            管理后台
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await signOut()
            router.push('/')
            router.refresh()
          }}
        >
          <LogOut />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
