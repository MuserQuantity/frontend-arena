'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, KeyRound, LogOut, ShieldCheck, User } from 'lucide-react'
import { signOut } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import { useI18n } from '@/components/i18n/provider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

function Avatar({ initial, image, className }: { initial: string; image?: string | null; className: string }) {
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const element = imageRef.current
    if (image && element?.complete && element.naturalWidth === 0) {
      setFailedImage(image)
    }
  }, [image])

  if (image && image !== failedImage) {
    return (
      <img
        ref={imageRef}
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedImage(image)}
        className={cn('shrink-0 rounded-full object-cover', className)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-linear-to-br from-[#0b70c7] to-[#0a2547] font-semibold text-white',
        className,
      )}
    >
      {initial}
    </span>
  )
}

export function UserMenu({
  name,
  email,
  image,
  isAdmin,
}: {
  name: string
  email: string
  image?: string | null
  isAdmin: boolean
}) {
  const router = useRouter()
  const { t } = useI18n()
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('账户菜单')}
        className="group inline-flex h-9 items-center gap-2 rounded-full border border-border bg-panel/60 pr-2.5 pl-1 text-text-muted transition-colors duration-200 hover:border-border-strong hover:text-text data-popup-open:border-border-strong data-popup-open:text-text"
      >
        <Avatar initial={initial} image={image} className="size-7 text-[12px]" />
        <span className="hidden max-w-[120px] truncate text-[13px] font-medium md:inline">{name}</span>
        <ChevronDown className="size-3.5 transition-transform duration-300 ease-glide group-data-popup-open:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 px-2.5 py-2">
            <Avatar initial={initial} image={image} className="size-9 text-[14px]" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-[13.5px] font-semibold text-text">{name}</span>
              <span className="truncate text-[12px] font-normal text-text-dim">{email}</span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/me')}>
          <User />
          {t('个人空间')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/me?tab=api')}>
          <KeyRound />
          API Key
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem onClick={() => router.push('/admin')}>
            <ShieldCheck />
            {t('管理后台')}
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
          {t('退出登录')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
