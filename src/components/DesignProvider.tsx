'use client'

import { ConfigProvider } from 'antd'
import { MotionConfig } from 'motion/react'
import { AntdRegistry } from '@ant-design/nextjs-registry'
import zh from 'antd/locale/zh_CN'
import en from 'antd/locale/en_US'
import ja from 'antd/locale/ja_JP'

const family = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", "PingFang SC", "Hiragino Sans", "Microsoft YaHei", system-ui, sans-serif'

export default function DesignProvider({ children, locale = 'zh', accent = '#0071e3', admin = false }: {
  children: React.ReactNode; locale?: string; accent?: string; admin?: boolean
}) {
  return (
    <AntdRegistry>
      <ConfigProvider
        locale={locale === 'ja' ? ja : locale === 'en' ? en : zh}
        theme={{
          token: {
            colorPrimary: accent, colorLink: accent, colorText: '#1d1d1f', colorTextSecondary: '#65676d',
            colorBgLayout: '#f5f5f7', colorBorder: '#d9dce2', colorBorderSecondary: '#e9ebef',
            borderRadius: 10, borderRadiusLG: 16, borderRadiusSM: 7, fontFamily: family,
            controlHeight: admin ? 38 : 42, controlHeightLG: 46, fontSize: 14,
          },
          components: {
            Button: { primaryShadow: 'none', defaultShadow: 'none', fontWeight: 500 },
            Table: { headerBg: '#f8f9fb', headerColor: '#62666e', headerSplitColor: 'transparent', rowHoverBg: '#f6f9fd' },
            Menu: { itemSelectedBg: '#e5efff', itemSelectedColor: '#0066cc', itemHeight: 42, itemBorderRadius: 10 },
            Drawer: { paddingLG: 24 },
            Segmented: { trackBg: '#eceef1', itemSelectedBg: '#fff' },
          },
        }}
      >
        <div className={admin ? 'manager' : 'portal'} style={{ '--accent': accent } as React.CSSProperties}>
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </div>
      </ConfigProvider>
    </AntdRegistry>
  )
}
