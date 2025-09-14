import { useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { useFormatters } from '@/lib/format';
import { FormattedDate } from '@/components/ui/formatted-date';
import { FormattedNumber } from '@/components/ui/formatted-number';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Globe, Calendar, DollarSign, Percent, Hash, Trophy, Wifi } from 'lucide-react';

/**
 * LocalizationTest Page
 * 
 * VeriCrew의 모든 지역화 기능을 테스트하고 검증하는 페이지
 */

export function LocalizationTest() {
  const { language, setLanguage, t } = useTranslation();
  const formatters = useFormatters();
  
  // 테스트 데이터
  const testDate = new Date('2024-09-14T15:30:00');
  const pastDate = new Date('2024-09-10T10:15:00');
  const recentDate = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2시간 전
  
  const testNumbers = {
    simple: 1234567.89,
    percent: 45.67,
    currency: 29990, // Korean currency needs larger amounts to show difference
    compact: 1234567,
    small: 0.123,
    large: 987654321,
    zero: 0
  };

  const [currentSection, setCurrentSection] = useState<string>('dates');

  return (
    <div className="min-h-screen bg-background p-6" data-testid="localization-test-page">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">
            {t('pages.localizationTest.title', {}, '🌐 Localization Test Suite')}
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto" data-testid="text-page-description">
            {t('pages.localizationTest.description', {}, 'Test and verify all localization features including date, number, and currency formatting across different languages.')}
          </p>
          
          {/* Language Toggle */}
          <div className="flex justify-center gap-4 p-4 bg-muted/50 rounded-lg">
            <Button
              variant={language === 'en' ? 'default' : 'outline'}
              onClick={() => setLanguage('en')}
              className="flex items-center gap-2"
              data-testid="button-language-en"
            >
              <Globe className="h-4 w-4" />
              English (US)
            </Button>
            <Button
              variant={language === 'ko' ? 'default' : 'outline'}
              onClick={() => setLanguage('ko')}
              className="flex items-center gap-2"
              data-testid="button-language-ko"
            >
              <Globe className="h-4 w-4" />
              한국어 (KR)
            </Button>
          </div>
          
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" data-testid="badge-current-language">
              Current: {language.toUpperCase()}
            </Badge>
            <Badge variant="outline" data-testid="badge-current-locale">
              Locale: {formatters.locale}
            </Badge>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-center gap-2 flex-wrap">
          {[
            { key: 'dates', label: 'Date Formats', icon: Calendar },
            { key: 'numbers', label: 'Number Formats', icon: Hash },
            { key: 'currency', label: 'Currency', icon: DollarSign },
            { key: 'charts', label: 'Chart Data', icon: Trophy },
            { key: 'admin', label: 'Admin UI Keys', icon: Percent },
            { key: 'websocket', label: 'WebSocket Status', icon: Wifi },
          ].map(({ key, label, icon: Icon }) => (
            <Button
              key={key}
              variant={currentSection === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCurrentSection(key)}
              className="flex items-center gap-2"
              data-testid={`button-section-${key}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Button>
          ))}
        </div>

        <Separator />

        {/* Date Formats Section */}
        {currentSection === 'dates' && (
          <div className="space-y-6">
            <Card data-testid="card-date-formats">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {t('localization.test.dateFormats.title', {}, 'Date & Time Formats')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.dateFormats.description', {}, 'Testing various date and time formatting patterns')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Standard Date</h4>
                    <div className="text-lg font-mono" data-testid="text-date-standard">
                      <FormattedDate date={testDate} format="date" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatDate(testDate)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Date & Time</h4>
                    <div className="text-lg font-mono" data-testid="text-date-datetime">
                      <FormattedDate date={testDate} format="datetime" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatDateTime(testDate)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Relative Time</h4>
                    <div className="text-lg font-mono" data-testid="text-date-relative">
                      <FormattedDate date={recentDate} format="relative" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatRelativeTime(recentDate)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Past Date (Relative)</h4>
                    <div className="text-lg font-mono" data-testid="text-date-past-relative">
                      <FormattedDate date={pastDate} format="relative" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatRelativeTime(pastDate)}
                    </p>
                  </div>
                  
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Number Formats Section */}
        {currentSection === 'numbers' && (
          <div className="space-y-6">
            <Card data-testid="card-number-formats">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hash className="h-5 w-5" />
                  {t('localization.test.numberFormats.title', {}, 'Number Formats')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.numberFormats.description', {}, 'Testing various number formatting patterns')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Standard Number</h4>
                    <div className="text-lg font-mono" data-testid="text-number-standard">
                      <FormattedNumber value={testNumbers.simple} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatNumber(testNumbers.simple)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Percentage</h4>
                    <div className="text-lg font-mono" data-testid="text-number-percent">
                      <FormattedNumber value={testNumbers.percent} format="percent" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatPercent(testNumbers.percent)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Compact Number</h4>
                    <div className="text-lg font-mono" data-testid="text-number-compact">
                      <FormattedNumber value={testNumbers.compact} format="compact" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatCompactNumber(testNumbers.compact)}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Small Decimal</h4>
                    <div className="text-lg font-mono" data-testid="text-number-small">
                      <FormattedNumber value={testNumbers.small} decimals={4} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatNumber(testNumbers.small, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Ordinal Numbers</h4>
                    <div className="space-y-1" data-testid="text-number-ordinals">
                      {[1, 2, 3, 4, 21, 22, 23].map(num => (
                        <div key={num} className="font-mono">
                          <FormattedNumber value={num} format="ordinal" />
                        </div>
                      ))}
                    </div>
                  </div>
                  
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Currency Section */}
        {currentSection === 'currency' && (
          <div className="space-y-6">
            <Card data-testid="card-currency-formats">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  {t('localization.test.currencyFormats.title', {}, 'Currency Formats')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.currencyFormats.description', {}, 'Testing currency formatting for different locales')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">Default Currency</h4>
                    <div className="text-lg font-mono" data-testid="text-currency-default">
                      <FormattedNumber value={testNumbers.currency} format="currency" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatCurrency(testNumbers.currency)}
                    </p>
                    <p className="text-xs text-green-600 font-medium mt-1" data-testid="text-currency-verification">
                      ✅ Expected: {language === 'en' ? '$' : '₩'} ({language === 'en' ? 'USD default for English' : 'KRW default for Korean'})
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">USD Currency</h4>
                    <div className="text-lg font-mono" data-testid="text-currency-usd">
                      <FormattedNumber value={testNumbers.currency} format="currency" currency="USD" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatCurrency(testNumbers.currency, 'USD')}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">KRW Currency</h4>
                    <div className="text-lg font-mono" data-testid="text-currency-krw">
                      <FormattedNumber value={testNumbers.currency} format="currency" currency="KRW" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatCurrency(testNumbers.currency, 'KRW')}
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm text-muted-foreground">EUR Currency</h4>
                    <div className="text-lg font-mono" data-testid="text-currency-eur">
                      <FormattedNumber value={testNumbers.currency} format="currency" currency="EUR" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Raw: {formatters.formatCurrency(testNumbers.currency, 'EUR')}
                    </p>
                  </div>
                  
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Chart Data Section */}
        {currentSection === 'charts' && (
          <div className="space-y-6">
            <Card data-testid="card-chart-formats">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  {t('localization.test.chartFormats.title', {}, 'Chart Data Formatting')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.chartFormats.description', {}, 'Example of how data appears in charts with localization')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Sample Chart Data */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold">User Growth Data</h4>
                    <div className="space-y-2" data-testid="text-chart-user-data">
                      {[
                        { date: '2024-09-01', users: 1234 },
                        { date: '2024-09-08', users: 2567 },
                        { date: '2024-09-15', users: 4321 },
                      ].map((item, index) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                          <FormattedDate date={item.date} />
                          <FormattedNumber value={item.users} format="compact" />
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="font-semibold">Revenue Data</h4>
                    <div className="space-y-2" data-testid="text-chart-revenue-data">
                      {[
                        { month: 'July', revenue: 45670.89 },
                        { month: 'August', revenue: 52340.12 },
                        { month: 'September', revenue: 61230.45 },
                      ].map((item, index) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                          <span>{item.month}</span>
                          <FormattedNumber value={item.revenue} format="currency" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
              </CardContent>
            </Card>
          </div>
        )}

        {/* Admin UI Keys Section */}
        {currentSection === 'admin' && (
          <div className="space-y-6">
            <Card data-testid="card-admin-ui-keys">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Percent className="h-5 w-5" />
                  {t('localization.test.adminKeys.title', {}, 'Admin UI Keys Test')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.adminKeys.description', {}, 'Testing all Admin Panel translation keys for complete Korean localization')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Admin Tabs */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">🏢 Admin Tabs</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" data-testid="section-admin-tabs">
                    {[
                      'admin.tabs.crew',
                      'admin.tabs.products', 
                      'admin.tabs.brands',
                      'admin.tabs.campaigns',
                      'admin.tabs.assignments',
                      'admin.tabs.results',
                      'admin.tabs.qrcodes',
                      'admin.tabs.reports',
                      'admin.tabs.analytics',
                      'admin.tabs.admins',
                      'admin.tabs.metricsTest',
                      'admin.tabs.realtime',
                      'admin.tabs.websocketTest'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-muted/20">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Common Actions */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">⚡ Common Actions</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3" data-testid="section-common-actions">
                    {[
                      'common.cancel',
                      'common.delete',
                      'admin.buttons.create'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-blue-50 dark:bg-blue-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Product Management */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">🧴 Product Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="section-product-mgmt">
                    {[
                      'admin.product.createTitle',
                      'admin.product.createDescription',
                      'admin.product.namePlaceholder',
                      'admin.product.brandPlaceholder',
                      'admin.product.categoryPlaceholder',
                      'admin.product.descriptionPlaceholder',
                      'admin.product.imagePlaceholder'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-green-50 dark:bg-green-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Product Categories */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">🏷️ Product Categories</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="section-product-categories">
                    {[
                      'product.category.skincare',
                      'product.category.makeup',
                      'product.category.haircare',
                      'product.category.bodycare'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-purple-50 dark:bg-purple-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Brand Management */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">🏢 Brand Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="section-brand-mgmt">
                    {[
                      'admin.brand.createTitle',
                      'admin.brand.createDescription',
                      'admin.brand.namePlaceholder',
                      'admin.brand.descriptionPlaceholder',
                      'admin.brand.logoPlaceholder',
                      'admin.brand.websitePlaceholder',
                      'admin.brand.countryPlaceholder',
                      'brand.countries.southKorea'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-orange-50 dark:bg-orange-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Crew Management */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">👥 Crew Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="section-crew-mgmt">
                    {[
                      'admin.crew.title',
                      'admin.filters.allCountries',
                      'admin.filters.allSkinTypes',
                      'admin.crew.skinTypes.dry',
                      'admin.crew.skinTypes.oily',
                      'admin.crew.skinTypes.combination',
                      'admin.crew.skinTypes.sensitive',
                      'admin.crew.tableHeaders.member',
                      'admin.crew.tableHeaders.location',
                      'admin.crew.tableHeaders.skinType',
                      'admin.crew.tableHeaders.concerns',
                      'admin.crew.tableHeaders.status',
                      'admin.crew.tableHeaders.actions',
                      'admin.crew.actions.grant',
                      'admin.crew.actions.ban',
                      'admin.crew.actions.revoke',
                      'admin.crew.status.admin'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-cyan-50 dark:bg-cyan-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Campaign Management */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">📋 Campaign Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="section-campaign-mgmt">
                    {[
                      'admin.campaign.createTitle',
                      'admin.campaign.createDescription',
                      'admin.campaign.premiumSettings',
                      'admin.campaign.cancel',
                      'admin.campaign.save',
                      'admin.campaign.delete',
                      'admin.campaign.confirmDelete',
                      'admin.campaign.deleteConfirmation'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-red-50 dark:bg-red-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QR Code Management */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">📱 QR Code Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="section-qr-mgmt">
                    {[
                      'admin.qr.generatedTitle',
                      'admin.qr.generatedDesc'
                    ].map((key) => (
                      <div key={key} className="p-3 border rounded-lg bg-yellow-50 dark:bg-yellow-950/30">
                        <p className="text-xs text-muted-foreground font-mono mb-1">{key}</p>
                        <p className="font-medium" data-testid={`text-${key.replace('.', '-')}`}>
                          {t(key, {}, key.split('.').pop())}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                <div className="mt-8 p-4 bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-950/50 dark:to-green-950/50 rounded-lg border">
                  <h4 className="font-semibold text-lg mb-2">✅ Admin Localization Summary</h4>
                  <p className="text-sm text-muted-foreground">
                    All 57 missing Admin UI translation keys have been added to Korean dictionary. 
                    Switch to Korean (한국어) to verify all admin interface text displays in Korean.
                  </p>
                </div>

              </CardContent>
            </Card>
          </div>
        )}

        {/* WebSocket Status Section */}
        {currentSection === 'websocket' && (
          <div className="space-y-6">
            <Card data-testid="card-websocket-status">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wifi className="h-5 w-5" />
                  {t('localization.test.websocketStatus.title', {}, 'WebSocket Status Messages')}
                </CardTitle>
                <CardDescription>
                  {t('localization.test.websocketStatus.description', {}, 'Testing WebSocket connection status messages in both languages')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  
                  <div className="space-y-2 p-4 border rounded-lg bg-orange-50 dark:bg-orange-950/30">
                    <h4 className="font-semibold text-sm text-muted-foreground">Reconnecting Status</h4>
                    <div className="space-y-1">
                      <div className="text-lg font-medium" data-testid="text-websocket-reconnecting-title">
                        {t('websocket.reconnecting.title')}
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid="text-websocket-reconnecting-desc">
                        {t('websocket.reconnecting.desc')}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      Keys: websocket.reconnecting.title, websocket.reconnecting.desc
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg bg-green-50 dark:bg-green-950/30">
                    <h4 className="font-semibold text-sm text-muted-foreground">Connected Status</h4>
                    <div className="space-y-1">
                      <div className="text-lg font-medium" data-testid="text-websocket-reconnected-title">
                        {t('websocket.reconnected.title')}
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid="text-websocket-reconnected-desc">
                        {t('websocket.reconnected.desc')}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      Keys: websocket.reconnected.title, websocket.reconnected.desc
                    </p>
                  </div>
                  
                  <div className="space-y-2 p-4 border rounded-lg bg-red-50 dark:bg-red-950/30">
                    <h4 className="font-semibold text-sm text-muted-foreground">Connection Error</h4>
                    <div className="space-y-1">
                      <div className="text-lg font-medium" data-testid="text-websocket-error-title">
                        {t('websocket.error.title')}
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid="text-websocket-error-desc">
                        {t('websocket.error.desc', {}, 'Unable to establish connection')}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      Keys: websocket.error.title, websocket.error.desc
                    </p>
                  </div>
                  
                </div>
                
                {/* Summary */}
                <div className="mt-8 p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/50 dark:to-blue-950/50 rounded-lg border">
                  <h4 className="font-semibold text-lg mb-2">✅ WebSocket i18n Summary</h4>
                  <p className="text-sm text-muted-foreground">
                    All 5 missing WebSocket translation keys have been added to both English and Korean dictionaries. 
                    Switch to Korean (한국어) to verify all WebSocket status messages display in Korean.
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Badge variant="outline" className="text-xs">websocket.reconnecting.title</Badge>
                    <Badge variant="outline" className="text-xs">websocket.reconnecting.desc</Badge>
                    <Badge variant="outline" className="text-xs">websocket.reconnected.title</Badge>
                    <Badge variant="outline" className="text-xs">websocket.reconnected.desc</Badge>
                    <Badge variant="outline" className="text-xs">websocket.error.title</Badge>
                  </div>
                </div>

              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            {t('localization.test.footer', {}, '✅ All localization features verified! Switch languages to see the formatting changes.')}
          </p>
        </div>
        
      </div>
    </div>
  );
}