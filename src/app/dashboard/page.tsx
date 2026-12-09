import type { Metadata } from 'next'
import { Section, SectionHeading } from '@/components/ui/Section'
import { BalanceBoard } from './BalanceBoard'
import { FtDashboard } from './FtDashboard'

export const metadata: Metadata = {
  title: '대시보드',
  description:
    '파운데이션 달란트(FT) 모의 시세로 차트 흐름을 예측해 보고, MST 네트워크 운영 지갑 잔액을 확인합니다.',
  alternates: { canonical: '/dashboard' },
}

export default function DashboardPage() {
  return (
    <>
      <FtDashboard />
      <Section tone="white" labelledBy="balances-title">
        <SectionHeading id="balances-title" title="주요 지갑 잔액" lead="운영 지갑별 MST 잔액과 API 동기화 상태를 확인하세요." />
        <BalanceBoard />
      </Section>
    </>
  )
}
