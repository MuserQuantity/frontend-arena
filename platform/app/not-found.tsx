import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Unlink } from 'lucide-react'
import { EmptyState } from '@/components/ledger'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = { title: '页面不存在' }

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container pt-6 pb-16">
        <EmptyState icon={Unlink} title="页面不存在或暂未公开">
          链接可能有误，或者对应的结果还没有上架、已经下架。
        </EmptyState>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn btn-solid">
            浏览全部结果 <ArrowRight />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
