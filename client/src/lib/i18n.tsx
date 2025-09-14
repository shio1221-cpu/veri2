import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'en' | 'ko';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Language dictionaries - English
const enDict = {
  // Navigation
  'nav.home': 'Home',
  'nav.dashboard': 'Dashboard',
  'nav.community': 'Community',
  'nav.rewards': 'Rewards',
  'nav.admin': 'Admin',
  'nav.logout': 'Logout',
  'nav.login': 'Login',
  'nav.discover': 'Discover',
  'nav.campaigns': 'Campaigns',
  
  // Landing Page - Hero Section
  'landing.hero.title': 'Validate Your K-Beauty Products with Real Users',
  'landing.hero.subtitle': 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.',
  'landing.hero.cta.brands': 'For Brands',
  'landing.hero.cta.creators': 'Join as Creator',
  'landing.hero.search.placeholder': 'Search for campaigns, brands, or products...',
  
  // Landing Page - Why VeriCrew
  'landing.why.title': 'Why VeriCrew?',
  'landing.why.authentic.title': 'Authentic Reviews',
  'landing.why.authentic.desc': 'Get genuine feedback from real users who match your target demographic',
  'landing.why.global.title': 'Global Reach',
  'landing.why.global.desc': 'Access diverse markets and cultural perspectives worldwide',
  'landing.why.content.title': 'Quality Content',
  'landing.why.content.desc': 'Receive professional photos, videos, and detailed reviews',
  'landing.why.data.title': 'Data-Driven Insights',
  'landing.why.data.desc': 'Track engagement, conversion rates, and audience sentiment',
  
  // Landing Page - How It Works
  'landing.how.title': 'How It Works',
  'landing.how.step1.title': '1. Create Campaign',
  'landing.how.step1.desc': 'Set up your product testing campaign with requirements and timeline',
  'landing.how.step2.title': '2. Select Testers',
  'landing.how.step2.desc': 'Choose from qualified applicants that match your target audience',
  'landing.how.step3.title': '3. Receive Content',
  'landing.how.step3.desc': 'Get authentic reviews, photos, and videos from real users',
  'landing.how.step4.title': '4. Amplify Results',
  'landing.how.step4.desc': 'Use generated content across your marketing channels',
  
  // Campaign Discovery
  'discovery.title': 'Discover Campaigns',
  'discovery.search.placeholder': 'Search campaigns...',
  'discovery.filters.brand': 'Brand',
  'discovery.filters.region': 'Region',
  'discovery.filters.skinType': 'Skin Type',
  'discovery.filters.status': 'Status',
  'discovery.filters.category': 'Category',
  'discovery.filters.all': 'All',
  'discovery.sort.deadline': 'Application Deadline',
  'discovery.sort.newest': 'Newest First',
  'discovery.sort.slots': 'Most Slots Available',
  'discovery.sort.brand': 'Brand Name',
  'discovery.status.active': 'Active',
  'discovery.status.pending': 'Pending',
  'discovery.status.completed': 'Completed',
  'discovery.urgent': 'Urgent',
  'discovery.apply': 'Apply Now',
  'discovery.viewDetails': 'View Details',
  'discovery.slotsRemaining': 'slots remaining',
  'discovery.daysLeft': 'days left',
  'discovery.hoursLeft': 'hours left',
  'discovery.applicationClosed': 'Application Closed',
  
  // Campaign Detail
  'detail.apply': 'Apply to Campaign',
  'detail.applied': 'Applied',
  'detail.full': 'Campaign Full',
  'detail.closed': 'Applications Closed',
  'detail.status.recruiting': 'Recruiting',
  'detail.status.testing': 'Product Testing',
  'detail.status.review': 'Review Phase',
  'detail.status.completed': 'Completed',
  'detail.overview': 'Overview',
  'detail.requirements': 'Requirements',
  'detail.timeline': 'Timeline',
  'detail.perks': 'Perks',
  'detail.gallery': 'Gallery',
  'detail.reviews': 'Reviews',
  'detail.relatedCampaigns': 'Related Campaigns',
  'detail.applicationForm.terms': 'I accept the terms and conditions',
  'detail.applicationForm.marketing': 'I agree to receive marketing communications',
  'detail.submit': 'Submit Application',
  'detail.submitting': 'Submitting...',
  
  // Crew Dashboard
  'crew.title': 'Your Dashboard',
  'crew.subtitle': 'Track your campaigns and submit reviews',
  'crew.welcome': 'Welcome back',
  'crew.campaigns.active': 'Active Campaigns',
  'crew.campaigns.pending': 'Pending Applications',
  'crew.campaigns.completed': 'Completed Campaigns',
  'crew.campaigns.none': 'No campaigns found',
  'crew.campaigns.empty': 'No campaigns assigned yet. Check back soon for new opportunities!',
  'crew.campaigns.defaultName': 'Beauty Product Campaign',
  'crew.campaigns.defaultDesc': 'Product testing campaign',
  'crew.cards.pendingReviews': 'Pending Reviews',
  'crew.cards.completed': 'Completed',
  'crew.shipping.confirm': 'Confirm Shipping',
  'crew.shipping.addressAccuracy': 'Please ensure your address is accurate - we\'ll ship product samples to this address!',
  'crew.status.shipping': 'Product shipping soon...',
  'crew.review.submit': 'Submit Review',
  'crew.profile.edit': 'Edit Profile',
  'crew.profile.editTitle': 'Edit Your Profile',
  'crew.profile.update': 'Update Profile',
  'crew.profile.saving': 'Saving...',
  'crew.actions.acceptConfirm': 'Accept & Confirm Address',
  'crew.form.country': 'Country',
  'crew.form.state': 'Region / State / Province',
  'crew.form.city': 'City',
  'crew.form.skinType': 'Skin Type',
  'crew.form.required': '*',
  'crew.form.countryPlaceholder': 'South Korea, United States, Brazil...',
  'crew.form.statePlaceholder': 'Gyeonggi-do, California, São Paulo...',
  'crew.form.cityPlaceholder': 'Seoul, Los Angeles, São Paulo...',
  'crew.skinType.dry': 'Dry',
  'crew.skinType.oily': 'Oily',
  'crew.skinType.combination': 'Combination',
  'crew.skinType.normal': 'Normal',
  'crew.skinType.sensitive': 'Sensitive',
  'crew.skinType.suffix': 'Skin',
  'crew.concerns.suffix': 'Concerns',
  
  // Community
  'community.title': 'Community',
  'community.categories.all': 'All Posts',
  'community.categories.general': 'General Discussion',
  'community.categories.reviews': 'Product Reviews',
  'community.categories.tips': 'Skincare Tips',
  'community.categories.ingredients': 'Ingredients',
  'community.categories.beginner': 'Beginner Tips',
  'community.categories.troubleshooting': 'Troubleshooting',
  'community.post.new': 'New Post',
  'community.post.title': 'Title',
  'community.post.content': 'Content',
  'community.post.category': 'Category',
  'community.post.tags': 'Tags',
  'community.post.create': 'Create Post',
  'community.comment.add': 'Add Comment',
  'community.comment.post': 'Post Comment',
  
  // Common UI
  'common.loading': 'Loading...',
  'common.error': 'Error',
  'common.success': 'Success',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.edit': 'Edit',
  'common.delete': 'Delete',
  'common.confirm': 'Confirm',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.previous': 'Previous',
  'common.close': 'Close',
  'common.submit': 'Submit',
  'common.view': 'View',
  'common.viewAll': 'View All',
  'common.readMore': 'Read More',
  'common.showLess': 'Show Less',
  
  // Gamification Dashboard
  'gamification.title': 'Rewards & Achievements',
  'gamification.subtitle': 'Track your progress, earn points, and unlock achievements as you contribute to VeriCrew',
  'gamification.totalPoints': 'Points',
  'gamification.progressTo': 'Progress to',
  'gamification.pointsToGo': 'points to go!',
  'gamification.currentStreak': 'Current Streak',
  'gamification.longestStreak': 'Longest Streak',
  'gamification.recentActivity': 'Recent Activity',
  'gamification.achievements': 'Achievements',
  'gamification.leaderboard': 'Leaderboard',
  'gamification.points.profileCompleted': 'Profile Completed',
  'gamification.points.reviewSubmitted': 'Review Submitted',
  'gamification.points.communityPost': 'Community Post',
  'gamification.points.communityComment': 'Community Comment',
  'gamification.points.dailyLogin': 'Daily Login',
  'gamification.points.achievementEarned': 'Achievement Unlocked',
  
  // Landing Page Features
  'landing.features.freeProducts': 'Free products to test and keep',
  'landing.features.earnRewards': 'Earn points and exclusive rewards',
  'landing.features.connectCommunity': 'Connect with beauty community',
  'landing.features.professionalGuidelines': 'Professional content guidelines',
  'landing.features.beforeAfter': 'Before/after documentation',
  'landing.features.videoTutorials': 'Video tutorials and reviews',
  'landing.features.analyticsReports': 'Detailed analytics reports',
  'landing.features.behaviorInsights': 'Consumer behavior insights',
  'landing.features.validationData': 'Market validation data',
  'landing.footer.beautyLovers': 'For Beauty Lovers',
  'landing.footer.browseCampaigns': 'Browse Campaigns',
  'landing.footer.joinCommunity': 'Join Community',
  'landing.footer.helpCenter': 'Help Center',
  'landing.footer.contactUs': 'Contact Us',
  'landing.footer.privacyPolicy': 'Privacy Policy',
  
  // Global UI
  'global.beautyProductPlatform': 'Beauty Product Testing Platform',
  'global.activeCampaigns': 'Active Campaigns',
  'global.partnerBrands': 'Partner Brands',
  'global.reviewsCreated': 'Reviews Created',
  'global.globalCommunity': 'Global Community',
  'global.authenticReviews': 'Authentic Reviews Only',
  'global.beautyJourney': 'Beauty Journey?',
  
  // Notifications & Messages
  'msg.loginRequired': 'Please log in to continue',
  'msg.applicationSubmitted': 'Application submitted successfully!',
  'msg.applicationFailed': 'Failed to submit application',
  'msg.profileUpdated': 'Profile updated successfully',
  'msg.profileUpdateFailed': 'Failed to update profile',
  'msg.unauthorized': 'You are not authorized to access this page',
  'msg.serverError': 'Server error occurred. Please try again.',
  'msg.accessDenied': 'Access Denied',
  'msg.adminRequired': 'Admin access required. Redirecting...',
  
  // Campaign Dashboard
  'campaign.search.placeholder': 'Search campaigns by name or brand...',
  'campaign.filter.allStatus': 'All Status',
  'campaign.filter.allRegions': 'All Regions',
  'campaign.filter.allBrands': 'All Brands',
  'campaign.noResults.filters': 'Try adjusting your filters or search terms',
  'campaign.noResults.empty': 'Create your first campaign to get started',
  
  // Campaign Details
  'campaign.detail.invalidCampaign': 'Invalid Campaign',
  'campaign.detail.notFound': 'Campaign Not Found',
  'campaign.detail.idRequired': 'Campaign ID is required',
  'campaign.detail.linkCopied': 'Link Copied',
  'campaign.detail.linkCopiedDesc': 'Campaign link copied to clipboard!',
  'campaign.detail.inactive': 'Campaign Inactive',
  'campaign.detail.notStarted': 'Applications Not Open',
  'campaign.detail.closed': 'Applications Closed',
  'campaign.detail.fullyBooked': 'Fully Booked',
  'campaign.detail.applyNow': 'Apply Now',
  'campaign.detail.cannotApply': 'Cannot Apply',
  'campaign.detail.totalCampaigns': 'Total Campaigns',
  'campaign.detail.performance': 'Campaign Performance',
  'campaign.detail.recent': 'Recent Campaigns',
  'campaign.detail.eligibilityTitle': 'Eligibility Requirements',
  'campaign.detail.eligibilityDesc': 'Please complete your profile to meet all eligibility requirements.',
  'campaign.detail.idMissing': 'The campaign ID is missing or invalid.',
  'campaign.detail.backToDiscovery': 'Back to Discovery',
  'campaign.detail.notFoundDesc': "The campaign you're looking for doesn't exist or has been removed.",
  'campaign.detail.inactiveDesc': 'This campaign is currently paused or completed',
  'campaign.detail.notStartedDesc': 'Application window has not opened yet',
  'campaign.detail.closedDesc': 'The application deadline has passed',
  'campaign.detail.fullyBookedDesc': 'All testing slots have been filled',
  'campaign.detail.applyNowDesc': 'Applications are currently being accepted',
  'campaign.detail.cannotApplyDesc': 'Please check back later',
};

// Language dictionaries - Korean
const koDict = {
  // Navigation
  'nav.home': '홈',
  'nav.dashboard': '대시보드',
  'nav.community': '커뮤니티',
  'nav.rewards': '리워드',
  'nav.admin': '관리자',
  'nav.logout': '로그아웃',
  'nav.login': '로그인',
  'nav.discover': '캠페인 찾기',
  'nav.campaigns': '캠페인',
  
  // Landing Page - Hero Section
  'landing.hero.title': '실제 사용자와 함께 K-뷰티 제품을 검증하세요',
  'landing.hero.subtitle': '전 세계 뷰티 애호가들과 연결하여 제품을 테스트하고 리뷰를 받아 진정한 참여를 이끌어내는 콘텐츠를 만들어보세요.',
  'landing.hero.cta.brands': '브랜드용',
  'landing.hero.cta.creators': '크리에이터 가입',
  'landing.hero.search.placeholder': '캠페인, 브랜드, 제품을 검색하세요...',
  
  // Landing Page - Why VeriCrew
  'landing.why.title': '왜 VeriCrew일까요?',
  'landing.why.authentic.title': '진정한 리뷰',
  'landing.why.authentic.desc': '타겟 고객층과 일치하는 실제 사용자들로부터 진정한 피드백을 받으세요',
  'landing.why.global.title': '글로벌 리치',
  'landing.why.global.desc': '전 세계 다양한 시장과 문화적 관점에 접근하세요',
  'landing.why.content.title': '고품질 콘텐츠',
  'landing.why.content.desc': '전문적인 사진, 비디오, 상세한 리뷰를 받아보세요',
  'landing.why.data.title': '데이터 기반 인사이트',
  'landing.why.data.desc': '참여도, 전환율, 고객 감정을 추적하세요',
  
  // Landing Page - How It Works
  'landing.how.title': '이용 방법',
  'landing.how.step1.title': '1. 캠페인 생성',
  'landing.how.step1.desc': '요구사항과 일정을 포함한 제품 테스트 캠페인을 설정하세요',
  'landing.how.step2.title': '2. 테스터 선정',
  'landing.how.step2.desc': '타겟 고객과 일치하는 자격을 갖춘 지원자들 중에서 선택하세요',
  'landing.how.step3.title': '3. 콘텐츠 수령',
  'landing.how.step3.desc': '실제 사용자들로부터 진정한 리뷰, 사진, 비디오를 받아보세요',
  'landing.how.step4.title': '4. 결과 확산',
  'landing.how.step4.desc': '생성된 콘텐츠를 마케팅 채널 전반에 활용하세요',
  
  // Campaign Discovery
  'discovery.title': '캠페인 찾기',
  'discovery.search.placeholder': '캠페인 검색...',
  'discovery.filters.brand': '브랜드',
  'discovery.filters.region': '지역',
  'discovery.filters.skinType': '피부 타입',
  'discovery.filters.status': '상태',
  'discovery.filters.category': '카테고리',
  'discovery.filters.all': '전체',
  'discovery.sort.deadline': '지원 마감일',
  'discovery.sort.newest': '최신순',
  'discovery.sort.slots': '가장 많은 잔여 슬롯',
  'discovery.sort.brand': '브랜드명',
  'discovery.status.active': '활성',
  'discovery.status.pending': '대기중',
  'discovery.status.completed': '완료',
  'discovery.urgent': '긴급',
  'discovery.apply': '지금 지원',
  'discovery.viewDetails': '자세히 보기',
  'discovery.slotsRemaining': '개 슬롯 남음',
  'discovery.daysLeft': '일 남음',
  'discovery.hoursLeft': '시간 남음',
  'discovery.applicationClosed': '지원 마감',
  
  // Campaign Detail
  'detail.apply': '캠페인 지원',
  'detail.applied': '지원 완료',
  'detail.full': '캠페인 정원 마감',
  'detail.closed': '지원 마감',
  'detail.status.recruiting': '모집중',
  'detail.status.testing': '제품 테스트',
  'detail.status.review': '리뷰 단계',
  'detail.status.completed': '완료',
  'detail.overview': '개요',
  'detail.requirements': '요구사항',
  'detail.timeline': '일정',
  'detail.perks': '혜택',
  'detail.gallery': '갤러리',
  'detail.reviews': '리뷰',
  'detail.relatedCampaigns': '관련 캠페인',
  'detail.applicationForm.terms': '이용약관에 동의합니다',
  'detail.applicationForm.marketing': '마케팅 커뮤니케이션 수신에 동의합니다',
  'detail.submit': '지원서 제출',
  'detail.submitting': '제출 중...',
  
  // Crew Dashboard
  'crew.title': '내 대시보드',
  'crew.subtitle': '캠페인을 추적하고 리뷰를 제출하세요',
  'crew.welcome': '다시 오신 것을 환영합니다',
  'crew.campaigns.active': '활성 캠페인',
  'crew.campaigns.pending': '지원 대기 중',
  'crew.campaigns.completed': '완료된 캠페인',
  'crew.campaigns.none': '캠페인이 없습니다',
  'crew.campaigns.empty': '아직 배정된 캠페인이 없습니다. 곧 새로운 기회를 확인해보세요!',
  'crew.campaigns.defaultName': '뷰티 제품 캠페인',
  'crew.campaigns.defaultDesc': '제품 테스트 캠페인',
  'crew.cards.pendingReviews': '대기 중인 리뷰',
  'crew.cards.completed': '완료됨',
  'crew.shipping.confirm': '배송 확인',
  'crew.shipping.addressAccuracy': '주소가 정확한지 확인해 주세요 - 이 주소로 제품 샘플을 배송합니다!',
  'crew.status.shipping': '제품 배송 예정...',
  'crew.review.submit': '리뷰 제출',
  'crew.profile.edit': '프로필 편집',
  'crew.profile.editTitle': '프로필 편집',
  'crew.profile.update': '프로필 업데이트',
  'crew.profile.saving': '저장 중...',
  'crew.actions.acceptConfirm': '수락 및 주소 확인',
  'crew.form.country': '국가',
  'crew.form.state': '지역 / 주 / 도',
  'crew.form.city': '도시',
  'crew.form.skinType': '피부 타입',
  'crew.form.required': '*',
  'crew.form.countryPlaceholder': '대한민국, 미국, 브라질...',
  'crew.form.statePlaceholder': '경기도, 캘리포니아, 상파울루...',
  'crew.form.cityPlaceholder': '서울, 로스앤젤레스, 상파울루...',
  'crew.skinType.dry': '건성',
  'crew.skinType.oily': '지성',
  'crew.skinType.combination': '복합성',
  'crew.skinType.normal': '보통',
  'crew.skinType.sensitive': '민감성',
  'crew.skinType.suffix': '피부',
  'crew.concerns.suffix': '개의 고민',
  
  // Community
  'community.title': '커뮤니티',
  'community.categories.all': '전체 게시글',
  'community.categories.general': '일반 토론',
  'community.categories.reviews': '제품 리뷰',
  'community.categories.tips': '스킨케어 팁',
  'community.categories.ingredients': '성분',
  'community.categories.beginner': '초보자 팁',
  'community.categories.troubleshooting': '문제 해결',
  'community.post.new': '새 게시글',
  'community.post.title': '제목',
  'community.post.content': '내용',
  'community.post.category': '카테고리',
  'community.post.tags': '태그',
  'community.post.create': '게시글 작성',
  'community.comment.add': '댓글 추가',
  'community.comment.post': '댓글 게시',
  
  // Common UI
  'common.loading': '로딩 중...',
  'common.error': '오류',
  'common.success': '성공',
  'common.cancel': '취소',
  'common.save': '저장',
  'common.edit': '편집',
  'common.delete': '삭제',
  'common.confirm': '확인',
  'common.back': '뒤로',
  'common.next': '다음',
  'common.previous': '이전',
  'common.close': '닫기',
  'common.submit': '제출',
  'common.view': '보기',
  'common.viewAll': '전체 보기',
  'common.readMore': '더 보기',
  'common.showLess': '간단히 보기',
  
  // Gamification Dashboard
  'gamification.title': '리워드 및 업적',
  'gamification.subtitle': 'VeriCrew에 기여하면서 진행 상황을 추적하고, 포인트를 얻고, 업적을 달성하세요',
  'gamification.totalPoints': '포인트',
  'gamification.progressTo': '다음 단계까지 진행률',
  'gamification.pointsToGo': '포인트 남음!',
  'gamification.currentStreak': '현재 연속 기록',
  'gamification.longestStreak': '최장 연속 기록',
  'gamification.recentActivity': '최근 활동',
  'gamification.achievements': '업적',
  'gamification.leaderboard': '리더보드',
  'gamification.points.profileCompleted': '프로필 완성',
  'gamification.points.reviewSubmitted': '리뷰 제출',
  'gamification.points.communityPost': '커뮤니티 게시글',
  'gamification.points.communityComment': '커뮤니티 댓글',
  'gamification.points.dailyLogin': '일일 로그인',
  'gamification.points.achievementEarned': '업적 달성',
  
  // Landing Page Features
  'landing.features.freeProducts': '무료 제품 테스트 및 증정',
  'landing.features.earnRewards': '포인트 적립 및 독점 리워드',
  'landing.features.connectCommunity': '뷰티 커뮤니티와 연결',
  'landing.features.professionalGuidelines': '전문적인 콘텐츠 가이드라인',
  'landing.features.beforeAfter': '사용 전후 비교 문서화',
  'landing.features.videoTutorials': '비디오 튜토리얼 및 리뷰',
  'landing.features.analyticsReports': '상세한 분석 리포트',
  'landing.features.behaviorInsights': '소비자 행동 인사이트',
  'landing.features.validationData': '시장 검증 데이터',
  'landing.footer.beautyLovers': '뷰티 애호가들을 위해',
  'landing.footer.browseCampaigns': '캠페인 둘러보기',
  'landing.footer.joinCommunity': '커뮤니티 가입',
  'landing.footer.helpCenter': '도움말 센터',
  'landing.footer.contactUs': '문의하기',
  'landing.footer.privacyPolicy': '개인정보처리방침',
  
  // Global UI
  'global.beautyProductPlatform': '뷰티 제품 테스팅 플랫폼',
  'global.activeCampaigns': '활성 캠페인',
  'global.partnerBrands': '파트너 브랜드',
  'global.reviewsCreated': '리뷰 생성',
  'global.globalCommunity': '글로벌 커뮤니티',
  'global.authenticReviews': '진정한 리뷰만',
  'global.beautyJourney': '뷰티 여정?',
  
  // Notifications & Messages
  'msg.loginRequired': '계속하려면 로그인해 주세요',
  'msg.applicationSubmitted': '지원서가 성공적으로 제출되었습니다!',
  'msg.applicationFailed': '지원서 제출에 실패했습니다',
  'msg.profileUpdated': '프로필이 성공적으로 업데이트되었습니다',
  'msg.profileUpdateFailed': '프로필 업데이트에 실패했습니다',
  'msg.unauthorized': '이 페이지에 접근할 권한이 없습니다',
  'msg.serverError': '서버 오류가 발생했습니다. 다시 시도해 주세요.',
  'msg.accessDenied': '접근 거부',
  'msg.adminRequired': '관리자 권한이 필요합니다. 리다이렉트 중...',
  
  // Campaign Dashboard
  'campaign.search.placeholder': '캠페인 이름이나 브랜드로 검색...',
  'campaign.filter.allStatus': '전체 상태',
  'campaign.filter.allRegions': '전체 지역',
  'campaign.filter.allBrands': '전체 브랜드',
  'campaign.noResults.filters': '필터나 검색어를 조정해보세요',
  'campaign.noResults.empty': '첫 번째 캠페인을 만들어 시작하세요',
  
  // Campaign Details
  'campaign.detail.invalidCampaign': '잘못된 캠페인',
  'campaign.detail.notFound': '캠페인을 찾을 수 없습니다',
  'campaign.detail.idRequired': '캠페인 ID가 필요합니다',
  'campaign.detail.linkCopied': '링크 복사됨',
  'campaign.detail.linkCopiedDesc': '캠페인 링크가 클립보드에 복사되었습니다!',
  'campaign.detail.inactive': '비활성 캠페인',
  'campaign.detail.notStarted': '지원 시작 전',
  'campaign.detail.totalCampaigns': '전체 캠페인',
  'campaign.detail.performance': '캠페인 성과',
  'campaign.detail.recent': '최근 캠페인',
  'campaign.detail.closed': '지원 마감',
  'campaign.detail.fullyBooked': '마감됨',
  'campaign.detail.applyNow': '지금 지원',
  'campaign.detail.cannotApply': '지원 불가',
  'campaign.detail.eligibilityTitle': '자격 요건',
  'campaign.detail.eligibilityDesc': '모든 자격 요건을 충족하려면 프로필을 완성해 주세요.',
  'campaign.detail.idMissing': '캠페인 ID가 누락되었거나 잘못되었습니다.',
  'campaign.detail.backToDiscovery': '발견하기로 돌아가기',
  'campaign.detail.notFoundDesc': '찾고 있는 캠페인이 존재하지 않거나 삭제되었습니다.',
  'campaign.detail.inactiveDesc': '이 캠페인은 현재 일시 중단되었거나 완료되었습니다',
  'campaign.detail.notStartedDesc': '지원 기간이 아직 시작되지 않았습니다',
  'campaign.detail.closedDesc': '지원 마감일이 지났습니다',
  'campaign.detail.fullyBookedDesc': '모든 테스트 슬롯이 채워졌습니다',
  'campaign.detail.applyNowDesc': '현재 지원을 받고 있습니다',
  'campaign.detail.cannotApplyDesc': '나중에 다시 확인해 주세요',
};

const dictionaries = {
  en: enDict,
  ko: koDict,
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    // Get language from localStorage or default to English
    const saved = localStorage.getItem('vericrew-language');
    return (saved as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('vericrew-language', lang);
    // Update document language attribute for accessibility
    document.documentElement.lang = lang;
  };

  const t = (key: string, fallback?: string): string => {
    const dict = dictionaries[language];
    return dict[key as keyof typeof dict] || fallback || key;
  };

  // Set initial document language
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};