import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

/**
 * VeriCrew i18n Key Naming Convention
 * 
 * 🎯 Standardized Format: {area}.{section}.{item}
 * 
 * Examples:
 * - 'nav.menu.dashboard' - Navigation menu dashboard item
 * - 'charts.userGrowth.title' - User growth chart title
 * - 'errors.validation.required' - Validation required error
 * - 'common.actions.save' - Common save button
 * 
 * 📂 Areas:
 * - nav: Navigation (menus, links, breadcrumbs)
 * - charts: Chart titles, labels, tooltips, empty states
 * - errors: Error messages, validation messages
 * - common: Shared UI elements (buttons, loading, empty states)
 * - pages: Page-specific content (landing, about, etc.)
 * - forms: Form labels, placeholders, validation
 * - modals: Modal titles, descriptions, actions
 * - seo: Page titles, meta descriptions, og tags
 * - server: Server/API response messages
 * - gamification: Points, achievements, tiers
 * - community: Posts, comments, categories
 * - crew: Dashboard, campaigns, profile
 * - admin: Admin panel content
 * - review: Review system content
 * - discovery: Campaign discovery content
 * - onboarding: User onboarding flow
 * - shipping: Shipping and address content
 * - helpful: Vote system content
 * - landing: Landing page content
 * - about: About page content
 * - search: Search and filter content
 * 
 * 🔧 Standard Parameters:
 * - {count}: For counting items (1 user, 5 users)
 * - {name}: For entity names (Delete "Product X"?)
 * - {date}: For formatted dates
 * - {number}: For formatted numbers
 * - {startDate}, {endDate}: For date ranges
 * - {total}, {average}: For statistics
 * - {language}: For language switching
 */

export type Language = 'en' | 'ko';

// Explicit type alias for the translation function
export type TranslationFunction = (key: string, params?: Record<string, any>, fallback?: string) => string;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationFunction;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// 🔍 Missing Key Tracking System (Development Only)
interface MissingKeyTracker {
  missingKeys: Set<string>;
  log: boolean;
  report: () => MissingKeyReport;
}

interface MissingKeyReport {
  total: number;
  keys: string[];
  byArea: Record<string, number>;
  suggestions: string[];
}

const missingKeyTracker: MissingKeyTracker = {
  missingKeys: new Set(),
  log: import.meta.env.DEV,
  
  report(): MissingKeyReport {
    const keys = Array.from(this.missingKeys).sort();
    const byArea: Record<string, number> = {};
    const suggestions: string[] = [];
    
    keys.forEach(key => {
      const area = key.split('.')[0] || 'unknown';
      byArea[area] = (byArea[area] || 0) + 1;
      
      // Provide suggestions for common naming patterns
      if (!key.includes('.')) {
        suggestions.push(`Consider using a structured key like "common.${key}" or "pages.${key}"`);
      }
    });
    
    return {
      total: keys.length,
      keys,
      byArea,
      suggestions
    };
  }
};

// Language dictionaries - English
const enDict = {
  // Navigation
  'nav.home': 'Home',
  'nav.about': 'About',
  'nav.dashboard': 'Dashboard',
  'nav.community': 'Community',
  'nav.rewards': 'Rewards',
  'nav.admin': 'Admin',
  'nav.adminDashboard': 'Admin Dashboard',
  'nav.crewView': 'Crew View',
  'nav.campaignDashboard': 'Campaign Dashboard',
  'nav.logout': 'Logout',
  'nav.login': 'Login',
  'nav.discover': 'Discover',
  'nav.campaigns': 'Campaigns',
  'nav.profile': 'Profile',
  
  // Common UI - Actions
  'common.actions.submit': 'Submit',
  'common.actions.submitApplication': 'Submit Application',
  'common.actions.submitReview': 'Submit Review',
  'common.actions.confirm': 'Confirm',
  'common.actions.confirmShipping': 'Confirm Shipping',
  'common.actions.edit': 'Edit',
  'common.actions.editProfile': 'Edit Profile',
  'common.actions.save': 'Save',
  'common.actions.cancel': 'Cancel',
  'common.actions.delete': 'Delete',
  'common.actions.back': 'Back',

  // Common UI - Alias Keys (for backward compatibility)
  'common.cancel': 'Cancel', // alias for common.actions.cancel
  'common.delete': 'Delete', // alias for common.actions.delete
  'common.actions.next': 'Next',
  'common.actions.previous': 'Previous',
  'common.actions.close': 'Close',
  'common.actions.view': 'View',
  'common.actions.viewAll': 'View All',
  'common.actions.readMore': 'Read More',
  'common.actions.showLess': 'Show Less',
  'common.actions.refresh': 'Refresh',
  'common.actions.retry': 'Retry',
  'common.actions.tryAgain': 'Try Again',

  // Common UI - States (Expanded)
  'common.states.loading': 'Loading...',
  'common.states.saving': 'Saving...',
  'common.states.submitting': 'Submitting...',
  'common.states.updating': 'Updating...',
  'common.states.deleting': 'Deleting...',
  'common.states.processing': 'Processing...',
  'common.states.connecting': 'Connecting...',
  'common.states.uploading': 'Uploading...',
  'common.states.downloading': 'Downloading...',
  'common.states.authenticating': 'Authenticating...',
  'common.states.validating': 'Validating...',
  'common.states.searching': 'Searching...',
  'common.states.initializing': 'Initializing...',
  'common.states.syncing': 'Syncing...',
  'common.states.complete': 'Complete',
  'common.states.success': 'Success',
  'common.states.error': 'Error',
  'common.states.warning': 'Warning',
  'common.states.info': 'Info',
  'common.states.currentlyRunning': 'Currently running',

  // Common UI - Empty States (Expanded)
  'common.empty.noData': 'No data available',
  'common.empty.noResults': 'No results found',
  'common.empty.noItems': 'No items to display',
  'common.empty.noCampaigns': 'No campaigns available',
  'common.empty.noReviews': 'No reviews yet',
  'common.empty.noComments': 'No comments yet',
  'common.empty.noNotifications': 'No new notifications',
  'common.empty.noMessages': 'No messages',
  'common.empty.noUsers': 'No users found',
  'common.empty.noProducts': 'No products available',
  'common.empty.noBrands': 'No brands available',
  'common.empty.noContent': 'No content available',
  'common.empty.noHistory': 'No history available',
  'common.empty.noPosts': 'No posts yet',
  'common.empty.noActivity': 'No recent activity',
  'common.empty.noSearchResults': 'No search results found',

  // Common UI - Error States (Expanded)
  'common.errors.general': 'Something went wrong',
  'common.errors.network': 'Network connection error',
  'common.errors.timeout': 'Request timeout',
  'common.errors.notFound': 'Not found',
  'common.errors.forbidden': 'Access denied',
  'common.errors.unauthorized': 'Unauthorized access',
  'common.errors.validation': 'Validation error',
  'common.errors.serverError': 'Server error',
  'common.errors.clientError': 'Client error',
  'common.errors.badRequest': 'Bad request',
  'common.errors.connectionLost': 'Connection lost',
  'common.errors.sessionExpired': 'Session expired',
  'common.errors.rateLimited': 'Too many requests',
  'common.errors.maintenance': 'System under maintenance',
  'common.errors.tryAgain': 'Please try again',
  'common.errors.reload': 'Please reload the page',
  'common.errors.contactSupport': 'Please contact support',

  // Common UI - Timeframes
  'common.timeframe.allTime': 'All time',
  'common.timeframe.today': 'Today',
  'common.timeframe.yesterday': 'Yesterday',
  'common.timeframe.thisWeek': 'This week',
  'common.timeframe.lastWeek': 'Last week',
  'common.timeframe.thisMonth': 'This month',
  'common.timeframe.lastMonth': 'Last month',
  'common.timeframe.thisYear': 'This year',
  'common.timeframe.lastYear': 'Last year',

  // Common UI - Language Toggle
  'common.language.switchTo': 'Switch to {language}',
  'common.language.korean': 'Korean',
  'common.language.english': 'English',
  'common.language.current': 'Current language: {language}',

  // Common UI - Validation Messages
  'common.validation.required': 'This field is required',
  'common.validation.emailInvalid': 'Please enter a valid email address',
  'common.validation.passwordTooShort': 'Password must be at least 8 characters',
  'common.validation.passwordMismatch': 'Passwords do not match',
  'common.validation.numberInvalid': 'Please enter a valid number',
  'common.validation.dateInvalid': 'Please enter a valid date',
  'common.validation.urlInvalid': 'Please enter a valid URL',
  'common.validation.maxLength': 'Maximum {max} characters allowed',
  'common.validation.minLength': 'Minimum {min} characters required',

  // Charts - Common Labels (Expanded)
  'charts.common.noData': 'No data available for the selected period',
  'charts.common.loading': 'Loading chart data...',
  'charts.common.error': 'Failed to load chart data',
  'charts.common.refresh': 'Refresh',
  'charts.common.total': 'Total',
  'charts.common.average': 'Average',
  'charts.common.count': 'Count',
  'charts.common.percentage': 'Percentage',
  'charts.common.trend': 'Trend',
  'charts.common.growth': 'Growth',
  'charts.common.decline': 'Decline',
  'charts.common.stable': 'Stable',
  'charts.common.increase': 'Increase',
  'charts.common.decrease': 'Decrease',

  // Landing Page - Hero Section
  'landing.hero.title': 'Validate Your K-Beauty Products with Real Users',
  'landing.hero.subtitle': 'Join thousands of beauty enthusiasts discovering and testing the latest K-beauty innovations.',
  'landing.hero.headline': 'Your Reviews Become the Future of Brands',
  'landing.hero.subheadline': 'AI agents arrange perfect first encounters between you and brands, proving your sincere contributions as \'trust\'.',
  'landing.hero.cta.brands': 'For Brands',
  'landing.hero.cta.creators': 'Join as Creator',
  'landing.cta.primary': 'Start Survey Now',
  'landing.hero.search.placeholder': 'Search for campaigns, brands, or products...',
  
  // Landing Page - Trust Indicators
  'landing.trust.users': '10,000+ Users',
  'landing.trust.campaigns': '500+ Campaigns',
  'landing.trust.platform': 'Trusted Platform',
  
  // Landing Page - Floating Badges
  'landing.badges.authentic': 'Authentic Reviews',
  'landing.badges.rewards': 'Earn Rewards',
  
  // Landing Page - Benefits Section
  'landing.benefits.title': 'Why Choose VeriCrew?',
  'landing.benefits.subtitle': 'Join thousands of beauty enthusiasts and discover exclusive products',
  'landing.benefits.free.title': 'Free Products',
  'landing.benefits.free.desc': 'Test the latest K-beauty products before launch',
  'landing.benefits.rewards.title': 'Earn Rewards',
  'landing.benefits.rewards.desc': 'Get paid for authentic reviews and content creation',
  'landing.benefits.community.title': 'Join Community',
  'landing.benefits.community.desc': 'Connect with beauty enthusiasts worldwide',
  'landing.benefits.learnMore': 'Learn More About Our Platform',
  
  // Landing Page - Final CTA Section
  'landing.cta.title': 'Ready to Start Your Beauty Journey?',
  'landing.cta.subtitle': 'Join our community of beauty enthusiasts and start discovering amazing products today.',
  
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
  
  // Landing Page - QR Code Section
  'landing.qrcode.title': 'Quick Campaign Access',
  'landing.qrcode.desc': 'Scan QR codes to instantly join campaigns',
  'landing.qrcode.step1': 'Scan the QR code with your phone',
  'landing.qrcode.step2': 'Complete quick registration',
  'landing.qrcode.step3': 'Start testing products immediately',
  'landing.qrcode.recruit': 'Fast Recruitment',
  'landing.qrcode.secure': 'Secure Process',
  'landing.qrcode.instant': 'Instant Access',
  'landing.qrcode.global': 'Global Network',
  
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
  
  // Campaign Management
  'campaign.management.title': 'Campaign Management',
  'campaign.page.description': 'Manage your K-beauty testing campaigns with hotel reservation board style interface',
  'campaign.actions.create': 'Create Campaign',
  'campaign.metrics.total': 'Total Campaigns',
  'campaign.metrics.active': 'Active Campaigns',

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
  'crew.shipping.addressAccuracy': 'Please ensure your address is accurate - we\'ll ship product samples to this address!',
  'crew.status.shipping': 'Product shipping soon...',
  'crew.profile.update': 'Update Profile',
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
  'community.form.selectCategory': 'Select a category',
  'community.time.justNow': 'Just now',
  'community.time.hoursAgo': 'h ago',
  'community.buttons.posting': 'Posting...',
  'community.buttons.reply': 'Reply',
  'community.form.titlePlaceholder': "What's your question or topic?",
  'community.form.contentPlaceholder': 'Share your thoughts, experiences, or questions...',
  'community.form.tagsPlaceholder': 'acne, routine, winter-skincare',
  'community.comment.placeholder': 'Share your thoughts or advice...',
  
  // Helpful Vote System
  'helpful.vote': 'Helpful',
  'helpful.voted': 'Helpful!',
  'helpful.count': '{count} people found this helpful',
  'helpful.countSingle': '1 person found this helpful',
  'helpful.countNone': 'Be the first to mark this helpful',
  'helpful.cannotVoteOwn': 'Cannot vote on your own review',
  'helpful.cannotVoteOwnDesc': 'You cannot vote on your own review.',
  'helpful.addVote': 'Mark as helpful',
  'helpful.removeVote': 'Remove helpful vote',
  
  // Vote System Messages
  'vote.added': 'Marked as helpful!',
  'vote.addedDesc': 'Your vote has been recorded.',
  'vote.removed': 'Removed helpful vote',
  'vote.removedDesc': 'Your vote has been removed.',
  'vote.error': 'Failed to vote',
  'vote.errorDesc': 'Please try again.',
  
  // Review Sorting
  'sort.newest': 'Newest',
  'sort.helpful': 'Most Helpful',
  'sort.rating': 'Highest Rated',
  'sort.selectOption': 'Sort by',
  'sort.sortBy': 'Sort by:',
  
  // Review System
  'reviews.title': 'Reviews',
  'reviews.empty': 'No reviews yet',
  'reviews.emptyDesc': 'Be the first to share your experience!',
  'reviews.loading': 'Loading reviews...',
  'reviews.error': 'Failed to load reviews',
  'reviews.tryAgain': 'Try Again',
  'reviews.showAll': 'Show All Reviews',
  'reviews.hideReviews': 'Hide Reviews',
  
  // Gamification Dashboard
  'gamification.title': 'Rewards & Achievements',
  'gamification.subtitle': 'Track your progress, earn points, and unlock achievements as you contribute to VeriCrew',
  'gamification.totalPoints': 'Points',
  'gamification.progressTo': 'Progress to',
  'gamification.pointsToGo': 'points to go!',
  'gamification.currentStreak': 'Current Streak',
  'gamification.longestStreak': 'Longest Streak',
  'gamification.bestStreak': 'Best Streak',
  'gamification.days': 'days',
  'gamification.recentActivity': 'Recent Activity',
  'gamification.achievements': 'Achievements',
  'gamification.noAchievements': 'No achievements yet',
  'gamification.achievementsDesc': 'Complete activities to unlock achievements',
  'gamification.noActivity': 'No recent activity',
  'gamification.activityDesc': 'Your recent points and activities will appear here',
  'gamification.leaderboard': 'Leaderboard',
  'gamification.points.profileCompleted': 'Profile Completed',
  'gamification.points.reviewSubmitted': 'Review Submitted',
  'gamification.points.communityPost': 'Community Post',
  'gamification.points.communityComment': 'Community Comment',
  'gamification.points.dailyLogin': 'Daily Login',
  'gamification.points.achievementEarned': 'Achievement Unlocked',
  
  // Landing Page - New Keys
  'landing.problem.subtitle': 'We were born to solve this problem',
  'landing.problem.brands.title': 'Brand\'s Concern',
  'landing.problem.brands.quote': 'Even after spending so much money, it\'s hard to hear the voice of genuine customers who will truly love our products.',
  'landing.problem.consumers.title': 'Consumer\'s Concern',
  'landing.problem.consumers.quote': 'Among the overflowing promotional reviews, I\'m tired of not being able to trust which information is real.',
  'landing.solution.subtitle': 'We provide a completely new experience with AI matching and trust contracts',
  'landing.solution.ai.title': '① AI Matching Agent',
  'landing.solution.ai.desc': 'A personal manager who perfectly understands your profile and finds life campaigns for you',
  'landing.solution.verry.title': '② \'Verry Seed\' Pledge System',
  'landing.solution.verry.desc': 'Not just a simple review, but a promise of trust. Prove your responsibility through beautiful growth',
  'landing.solution.rewards.title': '③ Trust-Based Rewards',
  'landing.solution.rewards.desc': 'A place where sincere contributions return as greater honor and opportunities. Your influence becomes an asset',
  'landing.how.subtitle': 'From registration to rewards, a process anyone can easily understand',
  'landing.how.step1.title': '1. Detailed Profile Registration',
  'landing.how.step1.desc': 'Tell us your beauty DNA',
  'landing.how.step2.title': '2. AI Campaign Matching',
  'landing.how.step2.desc': 'The agent finds opportunities for you',
  'landing.how.step3.title': '3. \'Verry Seed\' Pledge',
  'landing.how.step3.desc': 'Promise your trust and participate in campaigns',
  'landing.how.step4.title': '4. Growth and Rewards',
  'landing.how.step4.desc': 'Submit reviews and grow your influence!',
  'landing.finalCta.subtitle': 'Become a genuine beauty influencer and a trusted voice for both brands and consumers.',
  'landing.finalCta.button': 'Prove Your Influence Right Now',
  'landing.finalCta.feature1': 'Completely Free Registration',
  'landing.finalCta.feature2': 'Can Leave Anytime',
  'landing.finalCta.feature3': 'Instant Matching Start',
  'landing.hero.badge': '🔥 Most Influential Beauty Crew',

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
  'msg.loginRequired.title': 'Authentication Required',
  'msg.loginRequired.desc': 'Please log in to apply for campaigns.',
  'msg.applicationSubmitted': 'Application submitted successfully!',
  'msg.applicationSubmitted.title': 'Application Submitted!',
  'msg.applicationSubmitted.desc': 'Your application has been submitted successfully.',
  'msg.applicationFailed': 'Failed to submit application',
  'msg.applicationFailed.title': 'Application Failed',
  'msg.applicationFailed.desc': 'Failed to submit application. Please try again.',
  'msg.profileUpdated': 'Profile updated successfully',
  'msg.profileUpdated.title': 'Profile Updated',
  'msg.profileUpdated.desc': 'Your profile has been updated successfully.',
  'msg.profileUpdateFailed': 'Failed to update profile',
  'msg.profileUpdateFailed.title': 'Update Failed',
  'msg.profileUpdateFailed.desc': 'Failed to update profile. Please try again.',
  'msg.unauthorized': 'You are not authorized to access this page',
  'msg.unauthorized.title': 'Unauthorized',
  'msg.unauthorized.desc': 'You are logged out. Logging in again...',
  'msg.serverError': 'Server error occurred. Please try again.',
  'msg.serverError.title': 'Server Error',
  'msg.serverError.desc': 'Server error occurred. Please try again.',
  'msg.accessDenied': 'Access Denied',
  'msg.adminRequired': 'Admin access required. Redirecting...',
  'msg.addressConfirmed.title': 'Address Confirmed',
  'msg.addressConfirmed.desc': 'Your shipping address has been confirmed successfully!',
  'msg.addressFailed.title': 'Address Error',
  'msg.addressFailed.desc': 'Failed to confirm shipping address. Please try again.',
  'msg.assignmentSuccess.title': 'Success',
  'msg.assignmentSuccess.desc': 'Campaign assignments created successfully!',
  'msg.assignmentFailed.title': 'Assignment Error',
  'msg.assignmentFailed.desc': 'Failed to create campaign assignments.',
  'msg.reviewSubmitted.title': 'Review Submitted',
  'msg.reviewSubmitted.desc': 'Your review has been submitted successfully!',
  'msg.reviewFailed.title': 'Review Error',
  'msg.reviewFailed.desc': 'Failed to submit review. Please try again.',
  'msg.selectionRequired.title': 'Selection Required',
  'msg.selectionRequired.desc': 'Please select a product and at least one crew member.',
  'msg.noAssignment.title': 'Error',
  'msg.noAssignment.desc': 'No assignment selected',
  'msg.accessDenied.title': 'Access Denied',
  'msg.accessDenied.desc': 'You are not authorized to access this page',
  'msg.error.accessDenied': 'Access Denied',
  'msg.error.adminRequired': 'Admin access required',
  'msg.eligibilityRequired.title': 'Eligibility Requirements',
  'msg.eligibilityRequired.desc': 'Please complete your profile to meet all eligibility requirements.',
  'msg.uploadError.title': 'Error',
  'msg.uploadError.desc': 'Failed to get upload URL',
  'msg.photoUploaded.title': 'Photo Uploaded',
  'msg.photoUploaded.desc': 'Photo uploaded successfully!',
  'msg.uploadWarning.title': 'Warning',
  'msg.uploadWarning.desc': 'Photo uploaded but permissions may not be set correctly',
  'msg.ratingRequired.title': 'Rating Required',
  'msg.ratingRequired.desc': 'Please provide an overall rating',
  'msg.postCreated.title': 'Post Created',
  'msg.postCreated.desc': 'Your post has been created successfully!',
  'msg.commentAdded.title': 'Comment Added',
  'msg.commentAdded.desc': 'Your comment has been added successfully!',
  'msg.generalError.title': 'Error',
  'msg.generalError.desc': 'An error occurred. Please try again.',
  
  // About Page
  'about.hero.title': 'About VeriCrew',
  'about.hero.tagline': 'From Product to Pal',
  'about.hero.subtitle': 'We bridge the gap between innovative K-beauty brands and passionate global consumers, creating authentic connections that drive real market success.',
  
  // Problem Section
  'about.problem.title': 'The K-Beauty Challenge',
  'about.problem.subtitle': 'Despite global love for K-beauty, brands face significant barriers to authentic market validation',
  'about.problem.stat1.number': '90%',
  'about.problem.stat1.text': 'Product failure rate in new markets',
  'about.problem.stat2.number': '67%',
  'about.problem.stat2.text': 'Cultural disconnect issues',
  'about.problem.stat3.number': '0',
  'about.problem.stat3.text': 'Reliable pre-launch data',
  'about.problem.stat4.number': '$2.3M',
  'about.problem.stat4.text': 'Average cost of failed product launch',
  
  // Solution Section
  'about.solution.title': 'Our Promise',
  'about.solution.subtitle': 'VeriCrew is your 나침반 (compass), not your 확성기 (megaphone)',
  'about.solution.desc': 'We don\'t just amplify your message – we guide you to the right audience with precision and authenticity. Through our global network of beauty enthusiasts, we provide genuine insights that help you navigate new markets with confidence.',
  'about.solution.feature1.title': 'Authentic Validation',
  'about.solution.feature1.desc': 'Real feedback from genuine users in your target markets',
  'about.solution.feature2.title': 'Cultural Intelligence',
  'about.solution.feature2.desc': 'Deep understanding of local beauty preferences and trends',
  'about.solution.feature3.title': 'Data-Driven Insights',
  'about.solution.feature3.desc': 'Actionable analytics to inform your market strategy',
  
  // For Brands Section
  'about.brands.title': 'For Brands',
  'about.brands.subtitle': 'Transform your product development with real user insights',
  'about.brands.benefit1.title': 'Reduce Risk',
  'about.brands.benefit1.desc': 'Validate products before major investments with authentic user feedback',
  'about.brands.benefit2.title': 'Expand Globally',
  'about.brands.benefit2.desc': 'Access diverse markets and understand cultural preferences',
  'about.brands.benefit3.title': 'Create Authentic Content',
  'about.brands.benefit3.desc': 'Generate genuine reviews and user-generated content that converts',
  'about.brands.benefit4.title': 'Build Community',
  'about.brands.benefit4.desc': 'Cultivate lasting relationships with your most passionate customers',
  
  // For Crew Section
  'about.crew.title': 'For The Crew',
  'about.crew.subtitle': 'Discover, test, and share your beauty journey',
  'about.crew.benefit1.title': 'Exclusive Access',
  'about.crew.benefit1.desc': 'First access to the latest K-beauty innovations before they hit the market',
  'about.crew.benefit2.title': 'Earn Rewards',
  'about.crew.benefit2.desc': 'Get compensated for your honest reviews and quality content creation',
  'about.crew.benefit3.title': 'Join Community',
  'about.crew.benefit3.desc': 'Connect with fellow beauty enthusiasts from around the world',
  'about.crew.benefit4.title': 'Make Impact',
  'about.crew.benefit4.desc': 'Influence product development and help brands create better products',
  
  // CTA Section
  'about.cta.title': 'Ready to Join the VeriCrew Revolution?',
  'about.cta.subtitle': 'Whether you\'re a brand looking to validate your next big idea or a beauty enthusiast ready to discover amazing products, VeriCrew is your platform.',
  'about.cta.brands': 'Partner With Us',
  'about.cta.crew': 'Join The Crew',

  // Review System
  'review.labels.overallRating': 'Overall Rating',
  'review.page.title': 'Submit Review',
  'review.page.description': 'Share your experience with this product',
  'review.errors.campaignNotFound': 'Campaign Not Found',
  'review.errors.campaignNotFoundDesc': 'The campaign assignment could not be found.',
  'review.buttons.backToDashboard': 'Back to Dashboard',
  'review.rating.clickToRate': 'Click to rate',
  'review.rating.poor': 'Poor',
  'review.rating.fair': 'Fair',
  'review.rating.good': 'Good',
  'review.rating.veryGood': 'Very Good',
  'review.rating.excellent': 'Excellent',
  'review.form.textureDescription': 'Please describe the texture',
  'review.form.detailedReview': 'Please provide a detailed review',
  'review.default.productCampaign': 'Product Campaign',
  'review.default.beautyProductTesting': 'Beauty product testing campaign',
  
  // Shipping Modal
  'shipping.modal.title': 'Confirm Shipping Address',
  'shipping.modal.description': 'Please confirm your shipping address for product delivery',
  'shipping.form.fullName': 'Full Name',
  'shipping.form.streetAddress': 'Street Address',
  'shipping.form.city': 'City',
  'shipping.form.state': 'State',
  'shipping.form.zipCode': 'Zip Code',
  'shipping.form.enterFullName': 'Enter full name',
  'shipping.form.cityLabel': 'City',
  'shipping.form.stateLabel': 'State',
  'shipping.form.streetPlaceholder': '123 Main Street',
  'shipping.form.zipPlaceholder': '90210',
  'shipping.form.cityPlaceholder': 'City',
  'shipping.form.statePlaceholder': 'CA',
  'shipping.actions.confirming': 'Confirming...',
  'shipping.buttons.confirmAddress': 'Confirm Address',

  // Search and Filters
  'search.placeholder.main': 'Search campaigns, brands, or products...',
  'search.filter.brandPlaceholder': 'Brand',
  'search.filter.regionPlaceholder': 'Region',
  'search.filter.skinTypePlaceholder': 'Skin Type',
  'search.filter.statusPlaceholder': 'Status',
  'search.filter.categoryPlaceholder': 'Category',
  
  // Filter Options - All
  'search.filter.allBrands': 'All Brands',
  'search.filter.allRegions': 'All Regions',
  'search.filter.allSkinTypes': 'All Skin Types',
  'search.filter.allCampaigns': 'All Campaigns',
  'search.filter.allCategories': 'All Categories',
  
  // Region Options
  'search.filter.korea': 'Korea',
  'search.filter.asiaPacific': 'Asia Pacific',
  'search.filter.global': 'Global',
  'search.filter.northAmerica': 'North America',
  'search.filter.europe': 'Europe',
  
  // Skin Type Options
  'search.filter.dry': 'Dry',
  'search.filter.oily': 'Oily',
  'search.filter.combination': 'Combination',
  'search.filter.normal': 'Normal',
  'search.filter.sensitive': 'Sensitive',
  
  // Status Options
  'search.filter.active': 'Active',
  'search.filter.upcoming': 'Upcoming',
  'search.filter.paused': 'Paused',
  'search.filter.completed': 'Completed',
  
  // Category Options
  'search.filter.skincare': 'Skincare',
  'search.filter.makeup': 'Makeup',
  
  // UI Labels
  'search.label.filters': 'Filters',
  'search.label.search': 'Search',
  'search.label.clear': 'Clear',
  'search.label.skinType': 'Skin Type',
  'search.label.status': 'Status',
  'search.label.category': 'Category',
  
  // Badge Prefixes
  'search.badge.search': 'Search',
  'search.badge.brand': 'Brand',
  'search.badge.region': 'Region',
  'search.badge.skin': 'Skin',
  'search.badge.status': 'Status',
  'search.badge.category': 'Category',

  // Admin Panel
  'admin.search.placeholder': 'Search crew, campaign, or product...',
  'admin.filter.statusPlaceholder': 'Filter by status',
  'admin.status.allStatuses': 'All Statuses',
  'admin.status.invited': 'Invited',
  'admin.status.accepted': 'Accepted',
  'admin.status.addressConfirmed': 'Address Confirmed',
  'admin.status.shipped': 'Shipped',
  'admin.status.inProgress': 'In Progress',
  'admin.status.reviewSubmitted': 'Review Submitted',
  'admin.status.completed': 'Completed',
  'admin.status.declined': 'Declined',
  'admin.status.cancelled': 'Cancelled',

  // Admin Tabs
  'admin.tabs.campaigns': 'Campaign Management',

  // Campaign Management
  'admin.campaign.title': 'Campaigns',
  'admin.campaign.create': 'Create Campaign',
  'admin.campaign.edit': 'Edit Campaign',
  'admin.campaign.delete': 'Delete Campaign',
  'admin.campaign.nocampaigns': 'No campaigns found',
  'admin.campaign.createNew': 'Create New Campaign',
  'admin.campaign.editTitle': 'Edit Campaign',
  'admin.campaign.createTitle': 'Create New Campaign',
  'admin.campaign.createDescription': 'Fill in the details to create a new campaign.',
  'admin.campaign.editDescription': 'Update the campaign information below.',

  // Campaign Form Fields
  'admin.campaign.name': 'Campaign Name',
  'admin.campaign.namePlaceholder': 'Enter campaign name',
  'admin.campaign.description': 'Description',
  'admin.campaign.descriptionPlaceholder': 'Enter campaign description',
  'admin.campaign.brand': 'Brand',
  'admin.campaign.selectBrand': 'Select a brand',
  'admin.campaign.product': 'Product',
  'admin.campaign.selectProduct': 'Select a product',
  'admin.campaign.region': 'Region',
  'admin.campaign.regionPlaceholder': 'Enter region',
  'admin.campaign.slotsTotal': 'Total Slots',
  'admin.campaign.testingPeriodDays': 'Testing Period (Days)',
  'admin.campaign.applicationStart': 'Application Start Date',
  'admin.campaign.applicationEnd': 'Application End Date',
  'admin.campaign.bannerImageUrl': 'Banner Image URL',
  'admin.campaign.bannerImagePlaceholder': 'Enter banner image URL',
  'admin.campaign.internalNotes': 'Internal Notes',
  'admin.campaign.internalNotesPlaceholder': 'Internal notes for admins only',
  'admin.campaign.perks': 'Campaign Perks',
  'admin.campaign.perksPlaceholder': 'Add a perk',
  'admin.campaign.addPerk': 'Add Perk',

  // Premium Campaign Features
  'admin.campaign.isPremium': 'Premium Campaign',
  'admin.campaign.isPremiumDescription': 'Enable eligibility requirements for this campaign',
  'admin.campaign.premiumSettings': 'Premium Campaign Settings',
  'admin.campaign.requiredTier': 'Minimum Tier Required',
  'admin.campaign.requiredTierDescription': 'Select the minimum tier level required to participate',
  'admin.campaign.selectRequiredTier': 'Select minimum tier',
  'admin.campaign.noTierRequired': 'No tier requirement',
  'admin.campaign.requiredVerry': 'Minimum Verry Points Required',
  'admin.campaign.requiredVerryDescription': 'Enter the minimum points required to participate (0 for no requirement)',

  // Tier Names
  'gamification.tier.bronze': 'Bronze',
  'gamification.tier.silver': 'Silver', 
  'gamification.tier.gold': 'Gold',
  'gamification.tier.platinum': 'Platinum',
  'gamification.tier.diamond': 'Diamond',

  // Campaign Actions
  'admin.campaign.save': 'Save Campaign',
  'admin.campaign.saving': 'Saving...',
  'admin.campaign.cancel': 'Cancel',
  'admin.campaign.confirmDelete': 'Are you sure you want to delete this campaign?',
  'admin.campaign.deleteConfirmation': 'This action cannot be undone.',

  // Success Messages
  'msg.campaignCreateSuccess.title': 'Success',
  'msg.campaignCreateSuccess.desc': 'Campaign created successfully!',
  'msg.campaignUpdateSuccess.title': 'Success', 
  'msg.campaignUpdateSuccess.desc': 'Campaign updated successfully!',
  'msg.campaignDeleteSuccess.title': 'Success',
  'msg.campaignDeleteSuccess.desc': 'Campaign deleted successfully!',

  // Error Messages
  'msg.campaignCreateFailed.title': 'Create Failed',
  'msg.campaignCreateFailed.desc': 'Failed to create campaign.',
  'msg.campaignUpdateFailed.title': 'Update Failed',
  'msg.campaignUpdateFailed.desc': 'Failed to update campaign.',
  'msg.campaignDeleteFailed.title': 'Delete Failed',
  'msg.campaignDeleteFailed.desc': 'Failed to delete campaign.',

  // Product Management
  'admin.product.editTitle': 'Edit Product',
  'admin.product.createTitle': 'Create New Product',
  'admin.product.editDescription': 'Update the product information below.',
  'admin.product.createDescription': 'Fill in the details to create a new product.',
  'admin.product.namePlaceholder': 'Enter product name',
  'admin.product.brandPlaceholder': 'Enter brand name',
  'admin.product.categoryPlaceholder': 'Select a category',
  'admin.product.descriptionPlaceholder': 'Enter product description',
  'admin.product.imagePlaceholder': 'Enter image URL',

  // Brand Management
  'admin.brand.editTitle': 'Edit Brand',
  'admin.brand.createTitle': 'Create New Brand',

  // Server API Error Messages
  'server.error.fetchUser': 'Failed to fetch user',
  'server.error.updateProfile': 'Failed to update profile',
  'server.error.fetchCrewMembers': 'Failed to fetch crew members',
  'server.error.fetchProducts': 'Failed to fetch products',
  'server.error.createProduct': 'Failed to create product',
  'server.error.updateProduct': 'Failed to update product',
  'server.error.deleteProduct': 'Failed to delete product',
  'server.error.createCampaign': 'Failed to create campaign',
  'server.error.createCampaignAssignments': 'Failed to create campaign assignments',
  'server.error.fetchSubmissionResults': 'Failed to fetch submission results',
  'server.error.fetchCampaignMetrics': 'Failed to fetch campaign metrics',
  'server.error.fetchCampaigns': 'Failed to fetch campaigns',
  'server.error.createQRCode': 'Failed to create QR code',
  'server.error.fetchQRCodes': 'Failed to fetch QR codes',
  'server.error.validateQRCode': 'Failed to validate QR code',
  'server.error.fetchAdminUsers': 'Failed to fetch admin users',
  'server.error.grantAdminPermission': 'Failed to grant admin permission',
  'server.error.revokeAdminPermission': 'Failed to revoke admin permission',
  'server.error.searchUsers': 'Failed to search users',
  'server.error.fetchReportsMetrics': 'Failed to fetch reports metrics',
  'server.error.fetchReportData': 'Failed to fetch report data',
  'server.error.trackQRCodeUsage': 'Failed to track QR code usage',
  'server.error.fetchQRCode': 'Failed to fetch QR code',
  'server.error.acceptCampaign': 'Failed to accept campaign',
  'server.error.updateShippingAddress': 'Failed to update shipping address',
  'server.error.submitReview': 'Failed to submit review',
  'server.error.fetchGamificationStatus': 'Failed to fetch gamification status',
  'server.error.fetchLeaderboard': 'Failed to fetch leaderboard',
  'server.error.fetchCommunityPosts': 'Failed to fetch community posts',
  'server.error.createPost': 'Failed to create post',
  'server.error.fetchComments': 'Failed to fetch comments',
  'server.error.createComment': 'Failed to create comment',
  'server.error.togglePostLike': 'Failed to toggle post like',
  'server.error.toggleCommentLike': 'Failed to toggle comment like',
  'server.error.fetchCampaignDetails': 'Failed to fetch campaign details',
  'server.error.applyToCampaign': 'Failed to apply to campaign',
  'server.error.fetchBrands': 'Failed to fetch brands',
  'server.error.createBrand': 'Failed to create brand',
  'server.error.updateBrand': 'Failed to update brand',
  'server.error.deleteBrand': 'Failed to delete brand',
  'server.error.getUploadUrl': 'Failed to get upload URL',
  'server.error.internalError': 'Internal server error',
  
  // Review Vote Messages
  'server.vote.created': 'Vote added successfully',
  'server.vote.deleted': 'Vote removed successfully',
  'server.vote.alreadyExists': 'You have already voted for this review',
  'server.vote.cannotVoteOwnReview': 'You cannot vote for your own review',
  'server.review.notFound': 'Review not found',
  
  // Server API Success Messages
  'server.success.deleteProduct': 'Product deleted successfully',
  'server.success.deleteBrand': 'Brand deleted successfully',
  'server.success.appliedToCampaign': 'Successfully applied to campaign',
  
  // Server API Validation Messages
  'server.validation.reviewIdRequired': 'Review ID is required',
  'server.validation.campaignUserRequired': 'Campaign ID and user IDs are required',
  'server.validation.assignmentIdRequired': 'Assignment ID is required',
  'server.validation.userIdRequired': 'User ID is required',
  'server.validation.searchQueryRequired': 'Search query is required',
  'server.validation.qrCodeIdRequired': 'QR code ID is required',
  'server.validation.assignmentProductRequired': 'Assignment ID and Product ID are required',
  'server.validation.campaignIdRequired': 'Campaign ID is required',
  'server.validation.invalidReportType': 'Invalid report type',
  
  // Server API Authorization Messages
  'server.auth.unauthorized': 'Unauthorized: Assignment does not belong to user',
  'server.auth.cannotRevokeSelf': 'Cannot revoke your own admin permissions',
  'server.auth.userNotFound': 'User not found',
  'server.auth.qrCodeNotFound': 'QR code not found',
  'server.auth.campaignNotFound': 'Campaign not found',
  
  // Server API Complex Messages with Parameters
  'server.complex.cannotDeleteProduct': 'Cannot delete product. It is being used in the following campaigns.',
  'server.complex.cannotDeleteBrand': 'Cannot delete brand. It is being used by the following products.',
  'server.complex.duplicateApplication': 'You have already applied to this campaign',
  'server.complex.campaignFull': 'This campaign is fully booked',
  'server.complex.applicationClosed': 'Application window is not currently open',

  // Charts - User Growth
  'charts.userGrowth.title': 'User Growth Trend',
  'charts.userGrowth.description': 'Daily user registration trends',
  'charts.userGrowth.dateRange': '{startDate} - {endDate}',

  // Charts - Campaign Status
  'charts.campaignStatus.title': 'Campaign Status Distribution',
  'charts.campaignStatus.description': 'Current status breakdown of all campaigns',
  'charts.campaignStatus.totalCount': 'Total: {total} campaigns',
  'charts.campaignStatus.active': 'Active',
  'charts.campaignStatus.completed': 'Completed',
  'charts.campaignStatus.paused': 'Paused',
  'charts.campaignStatus.draft': 'Draft',
  'charts.campaignStatus.cancelled': 'Cancelled',

  // Charts - Review Submissions
  'charts.reviewSubmissions.title': 'Review Submissions Trend',
  'charts.reviewSubmissions.description': 'Daily review submission activity',
  'charts.reviewSubmissions.dateRange': '{startDate} - {endDate}',

  // Charts - Rating Distribution
  'charts.ratingDistribution.title': 'Rating Distribution',
  'charts.ratingDistribution.description': 'Distribution of user ratings (1-5 stars)',
  'charts.ratingDistribution.stats': '{total} reviews • {average}⭐ average',

  // Charts - Campaign Creation
  'charts.campaignCreation.title': 'Campaign Creation Trend',
  'charts.campaignCreation.description': 'Monthly campaign creation activity',
  'charts.campaignCreation.yearRange': '{startYear} - {endYear}',
  'charts.campaignCreation.total': 'Total: {total} campaigns',

  // Charts - Common
  'charts.error.title': 'Chart Error',
  'charts.error.message': 'Unable to load chart data',
  'charts.noData.message': 'No data available for the selected period',

  // Charts - Labels and Units
  'charts.labels.campaignsCreated': 'Campaigns Created',
  'charts.labels.dailySignups': 'Daily Signups',
  'charts.labels.totalUsers': 'Total Users',
  'charts.labels.reviewSubmissions': 'Review Submissions',
  'charts.labels.averageRating': 'Average Rating',
  'charts.labels.reviewCount': 'Review Count',

  // Charts - Tooltips and Units
  'charts.tooltips.campaigns': 'campaigns',
  'charts.tooltips.users': 'users',
  'charts.tooltips.reviews': 'reviews',
  'charts.tooltips.submissions': 'Submissions',
  'charts.tooltips.stars': 'Stars',
  'charts.tooltips.starReviews': 'Star Reviews',
  'charts.tooltips.created': 'Created',
  
  // Onboarding - Steps
  'onboarding.step1.title': 'Join VeriCrew',
  'onboarding.step1.subtitle': 'Start your journey as a beauty product reviewer',
  'onboarding.step2.title': 'Complete Your Profile',
  'onboarding.step2.subtitle': 'Help us personalize your experience',
  'onboarding.step3.title': 'Welcome to VeriCrew!',
  'onboarding.step3.subtitle': 'You\'re all set to start receiving campaign invitations',
  
  // Onboarding - Form Labels
  'onboarding.form.email': 'Email Address',
  'onboarding.form.password': 'Password',
  'onboarding.form.birthYear': 'Birth Year',
  'onboarding.form.birthMonth': 'Birth Month',
  'onboarding.form.country': 'Country',
  'onboarding.form.region': 'Region / State / Province',
  'onboarding.form.city': 'City',
  'onboarding.form.skinTypeLabel': 'Primary Skin Type',
  'onboarding.form.skinConcernsLabel': 'Primary Skin Concerns',
  'onboarding.form.skinConcernsDescription': 'Select up to 3 of your primary skin concerns. This helps us recommend the best products for you!',
  
  // Onboarding - Placeholders
  'onboarding.placeholders.email': 'Enter your email',
  'onboarding.placeholders.password': 'Create a password',
  'onboarding.placeholders.birthYear': '1990',
  'onboarding.placeholders.birthMonth': '12',
  'onboarding.placeholders.country': 'South Korea, Brazil, France...',
  'onboarding.placeholders.region': 'Gyeonggi-do, Ontario, Queensland...',
  'onboarding.placeholders.city': 'Seoul, São Paulo, Berlin...',
  
  // Onboarding - Actions
  'onboarding.actions.googleLogin': 'Continue with Google',
  'onboarding.actions.createAccount': 'Create Account',
  'onboarding.actions.continue': 'Continue',
  'onboarding.actions.goToDashboard': 'Go to My Dashboard',
  'onboarding.actions.terms': 'By signing up, you agree to our Terms & Privacy Policy',
  'onboarding.actions.orContinueWith': 'Or continue with',
  
  // Onboarding - Welcome Section
  'onboarding.welcome.whatNext': 'What happens next?',
  'onboarding.welcome.emailNotification': 'We\'ll send you campaign invitations via email',
  'onboarding.welcome.checkDashboard': 'Check your dashboard for assigned campaigns',
  'onboarding.welcome.submitReviews': 'Test products and submit authentic reviews',
  
  // Onboarding - Skincare Types
  'onboarding.skincare.types.dry.label': 'Dry',
  'onboarding.skincare.types.oily.label': 'Oily',
  'onboarding.skincare.types.combination.label': 'Combination',
  'onboarding.skincare.types.normal.label': 'Normal',
  'onboarding.skincare.types.sensitive.label': 'Sensitive',
  
  // Onboarding - Skincare Concerns
  'onboarding.skincare.concerns.acne.label': 'Acne / Breakouts',
  'onboarding.skincare.concerns.acne.tooltip': 'For pimples, whiteheads, or frequent blemishes.',
  'onboarding.skincare.concerns.pores.label': 'Pores / Blackheads',
  'onboarding.skincare.concerns.pores.tooltip': 'For enlarged pores or clogged pores that appear as black dots, often on the nose and chin.',
  'onboarding.skincare.concerns.wrinkles.label': 'Wrinkles / Fine Lines',
  'onboarding.skincare.concerns.wrinkles.tooltip': 'For visible lines on the skin, often around the eyes and mouth.',
  'onboarding.skincare.concerns.firmness.label': 'Loss of Firmness / Elasticity',
  'onboarding.skincare.concerns.firmness.tooltip': 'When skin feels less bouncy or firm, and pillow marks tend to stay longer.',
  'onboarding.skincare.concerns.pigmentation.label': 'Dark Spots / Blemishes',
  'onboarding.skincare.concerns.pigmentation.tooltip': 'For post-acne marks, sun spots, or any kind of hyperpigmentation.',
  'onboarding.skincare.concerns.redness.label': 'Redness',
  'onboarding.skincare.concerns.redness.tooltip': 'For skin that often looks flushed or has persistent red patches.',
  'onboarding.skincare.concerns.dullness.label': 'Dullness / Lack of Radiance',
  'onboarding.skincare.concerns.dullness.tooltip': 'When skin looks tired, lacks a healthy glow, and appears lackluster.',
  'onboarding.skincare.concerns.texture.label': 'Uneven Skin Tone / Texture',
  'onboarding.skincare.concerns.texture.tooltip': 'When skin color is blotchy or the surface feels rough and bumpy.',
  'onboarding.skincare.concerns.dehydration.label': 'Dehydration / Dry Patches',
  'onboarding.skincare.concerns.dehydration.tooltip': 'When skin feels tight on the inside, even if oily on the surface, or has flaky spots.',
  
  // WebSocket - Connection Status
  'websocket.reconnecting.title': 'Reconnecting...',
  'websocket.reconnecting.desc': 'Attempting to restore connection',
  'websocket.reconnected.title': 'Connected',
  'websocket.reconnected.desc': 'Connection restored successfully',
  'websocket.error.title': 'Connection Error',
  'websocket.error.desc': 'Unable to establish connection',
  
  // SEO Meta Tags  
  'seo.about.title': 'About VeriCrew - K-Beauty Product Testing Platform',
  'seo.about.description': 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.',
  'seo.crew.title': 'VeriCrew Dashboard - K-Beauty Product Testing',
  'seo.crew.description': 'Track campaign progress, test products, and submit reviews on your VeriCrew crew dashboard.',
};

// Language dictionaries - Korean
const koDict = {
  // Navigation
  'nav.home': '홈',
  'nav.about': '소개',
  'nav.dashboard': '대시보드',
  'nav.community': '커뮤니티',
  'nav.rewards': '리워드',
  'nav.admin': '관리자',
  'nav.adminDashboard': '관리자 대시보드',
  'nav.crewView': '크루 뷰',
  'nav.campaignDashboard': '캠페인 대시보드',
  'nav.logout': '로그아웃',
  'nav.login': '로그인',
  'nav.discover': '캠페인 찾기',
  'nav.campaigns': '캠페인',
  'nav.profile': '프로필',
  
  // Common UI - Actions
  'common.actions.submit': '제출',
  'common.actions.submitApplication': '지원서 제출',
  'common.actions.submitReview': '리뷰 제출',
  'common.actions.confirm': '확인',
  'common.actions.confirmShipping': '배송 확인',
  'common.actions.edit': '편집',
  'common.actions.editProfile': '프로필 편집',
  'common.actions.save': '저장',
  'common.actions.cancel': '취소',
  'common.actions.delete': '삭제',
  'common.actions.back': '뒤로',

  // Common UI - Alias Keys (for backward compatibility)
  'common.cancel': '취소', // alias for common.actions.cancel
  'common.delete': '삭제', // alias for common.actions.delete
  'common.actions.next': '다음',
  'common.actions.previous': '이전',
  'common.actions.close': '닫기',
  'common.actions.view': '보기',
  'common.actions.viewAll': '전체 보기',
  'common.actions.readMore': '더 보기',
  'common.actions.showLess': '간단히 보기',
  'common.actions.refresh': '새로고침',
  'common.actions.retry': '다시 시도',
  'common.actions.tryAgain': '다시 시도해 주세요',

  // Common UI - States (Expanded)
  'common.states.loading': '로딩 중...',
  'common.states.saving': '저장 중...',
  'common.states.submitting': '제출 중...',
  'common.states.updating': '업데이트 중...',
  'common.states.deleting': '삭제 중...',
  'common.states.processing': '처리 중...',
  'common.states.connecting': '연결 중...',
  'common.states.uploading': '업로드 중...',
  'common.states.downloading': '다운로드 중...',
  'common.states.authenticating': '인증 중...',
  'common.states.validating': '검증 중...',
  'common.states.searching': '검색 중...',
  'common.states.initializing': '초기화 중...',
  'common.states.syncing': '동기화 중...',
  'common.states.complete': '완료',
  'common.states.success': '성공',
  'common.states.error': '오류',
  'common.states.warning': '경고',
  'common.states.info': '정보',
  'common.states.currentlyRunning': '현재 진행 중',

  // Common UI - Empty States (Expanded)
  'common.empty.noData': '데이터가 없습니다',
  'common.empty.noResults': '검색 결과가 없습니다',
  'common.empty.noItems': '표시할 항목이 없습니다',
  'common.empty.noCampaigns': '사용 가능한 캠페인이 없습니다',
  'common.empty.noReviews': '아직 리뷰가 없습니다',
  'common.empty.noComments': '아직 댓글이 없습니다',
  'common.empty.noNotifications': '새로운 알림이 없습니다',
  'common.empty.noMessages': '메시지가 없습니다',
  'common.empty.noUsers': '사용자를 찾을 수 없습니다',
  'common.empty.noProducts': '사용 가능한 제품이 없습니다',
  'common.empty.noBrands': '사용 가능한 브랜드가 없습니다',
  'common.empty.noContent': '사용 가능한 콘텐츠가 없습니다',
  'common.empty.noHistory': '사용 가능한 기록이 없습니다',
  'common.empty.noPosts': '아직 게시글이 없습니다',
  'common.empty.noActivity': '최근 활동이 없습니다',
  'common.empty.noSearchResults': '검색 결과를 찾을 수 없습니다',

  // Common UI - Error States (Expanded)
  'common.errors.general': '문제가 발생했습니다',
  'common.errors.network': '네트워크 연결 오류',
  'common.errors.timeout': '요청 시간 초과',
  'common.errors.notFound': '찾을 수 없습니다',
  'common.errors.forbidden': '접근이 거부되었습니다',
  'common.errors.unauthorized': '승인되지 않은 접근',
  'common.errors.validation': '유효성 검사 오류',
  'common.errors.serverError': '서버 오류',
  'common.errors.clientError': '클라이언트 오류',
  'common.errors.badRequest': '잘못된 요청',
  'common.errors.connectionLost': '연결이 끊어졌습니다',
  'common.errors.sessionExpired': '세션이 만료되었습니다',
  'common.errors.rateLimited': '요청이 너무 많습니다',
  'common.errors.maintenance': '시스템 점검 중',
  'common.errors.tryAgain': '다시 시도해 주세요',
  'common.errors.reload': '페이지를 새로고침해 주세요',
  'common.errors.contactSupport': '고객 지원팀에 문의해 주세요',

  // Common UI - Timeframes
  'common.timeframe.allTime': '전체 기간',
  'common.timeframe.today': '오늘',
  'common.timeframe.yesterday': '어제',
  'common.timeframe.thisWeek': '이번 주',
  'common.timeframe.lastWeek': '지난 주',
  'common.timeframe.thisMonth': '이번 달',
  'common.timeframe.lastMonth': '지난 달',
  'common.timeframe.thisYear': '올해',
  'common.timeframe.lastYear': '작년',

  // Common UI - Language Toggle
  'common.language.switchTo': '{language}로 전환',
  'common.language.korean': '한국어',
  'common.language.english': '영어',
  'common.language.current': '현재 언어: {language}',

  // Common UI - Validation Messages
  'common.validation.required': '필수 입력 항목입니다',
  'common.validation.emailInvalid': '올바른 이메일 주소를 입력해 주세요',
  'common.validation.passwordTooShort': '비밀번호는 최소 8자 이상이어야 합니다',
  'common.validation.passwordMismatch': '비밀번호가 일치하지 않습니다',
  'common.validation.numberInvalid': '올바른 숫자를 입력해 주세요',
  'common.validation.dateInvalid': '올바른 날짜를 입력해 주세요',
  'common.validation.urlInvalid': '올바른 URL을 입력해 주세요',
  'common.validation.maxLength': '최대 {max}자까지 입력 가능합니다',
  'common.validation.minLength': '최소 {min}자 이상 입력해야 합니다',

  // Charts - Common Labels (Expanded)
  'charts.common.noData': '선택한 기간의 데이터가 없습니다',
  'charts.common.loading': '차트 데이터 로딩 중...',
  'charts.common.error': '차트 데이터 로딩에 실패했습니다',
  'charts.common.refresh': '새로고침',
  'charts.common.total': '총계',
  'charts.common.average': '평균',
  'charts.common.count': '개수',
  'charts.common.percentage': '백분율',
  'charts.common.trend': '추세',
  'charts.common.growth': '성장',
  'charts.common.decline': '감소',
  'charts.common.stable': '안정',
  'charts.common.increase': '증가',
  'charts.common.decrease': '감소',
  
  // Helpful Vote System
  'helpful.vote': '유용해요',
  'helpful.voted': '유용해요!',
  'helpful.count': '{count}명이 도움이 되었다고 했어요',
  'helpful.countSingle': '1명이 도움이 되었다고 했어요',
  'helpful.countNone': '첫 번째로 유용하다고 표시해보세요',
  'helpful.cannotVoteOwn': '자신의 리뷰에는 투표할 수 없어요',
  'helpful.cannotVoteOwnDesc': '자신의 리뷰에는 투표할 수 없습니다.',
  'helpful.addVote': '유용하다고 표시',
  'helpful.removeVote': '유용해요 취소',
  
  // Vote System Messages
  'vote.added': '유용해요를 추가했습니다!',
  'vote.addedDesc': '투표가 기록되었습니다.',
  'vote.removed': '유용해요를 취소했습니다',
  'vote.removedDesc': '투표가 취소되었습니다.',
  'vote.error': '투표에 실패했습니다',
  'vote.errorDesc': '다시 시도해 주세요.',
  
  // Review Sorting
  'sort.newest': '최신순',
  'sort.helpful': '유용한 순',
  'sort.rating': '평점순',
  'sort.selectOption': '정렬 기준',
  'sort.sortBy': '정렬:',
  
  // Review System
  'reviews.title': '리뷰',
  'reviews.empty': '아직 리뷰가 없어요',
  'reviews.emptyDesc': '첫 번째로 경험을 공유해보세요!',
  'reviews.loading': '리뷰를 불러오는 중...',
  'reviews.error': '리뷰를 불러오지 못했어요',
  'reviews.tryAgain': '다시 시도',
  'reviews.showAll': '모든 리뷰 보기',
  'reviews.hideReviews': '리뷰 숨기기',
  
  // Landing Page - Hero Section
  'landing.hero.title': '실제 사용자와 함께 K-뷰티 제품을 검증하세요',
  'landing.hero.subtitle': '수천 명의 뷰티 애호가들과 함께 최신 K-뷰티 혁신 제품을 발견하고 테스트해보세요.',
  'landing.hero.headline': '당신의 리뷰가 브랜드의 미래가 됩니다',
  'landing.hero.subheadline': 'AI 에이전트가 당신과 브랜드를 위한 완벽한 첫 만남을 주선하고, 당신의 진솔한 기여를 \'신뢰\'로 증명합니다.',
  'landing.hero.cta.brands': '브랜드용',
  'landing.hero.cta.creators': '크리에이터 가입',
  'landing.cta.primary': '지금 바로 설문 작성하기',
  'landing.hero.search.placeholder': '캠페인, 브랜드, 제품을 검색하세요...',
  
  // Landing Page - Trust Indicators
  'landing.trust.users': '10,000+ 사용자',
  'landing.trust.campaigns': '500+ 캠페인',
  'landing.trust.platform': '신뢰할 수 있는 플랫폼',
  
  // Landing Page - Floating Badges
  'landing.badges.authentic': '진정한 리뷰',
  'landing.badges.rewards': '리워드 획득',
  
  // Landing Page - Benefits Section
  'landing.benefits.title': '왜 VeriCrew를 선택해야 할까요?',
  'landing.benefits.subtitle': '수천 명의 뷰티 애호가들과 함께 독점 제품을 발견하세요',
  'landing.benefits.free.title': '무료 제품',
  'landing.benefits.free.desc': '출시 전 최신 K-뷰티 제품을 테스트해보세요',
  'landing.benefits.rewards.title': '리워드 획득',
  'landing.benefits.rewards.desc': '진정한 리뷰와 콘텐츠 제작으로 보상을 받으세요',
  'landing.benefits.community.title': '커뮤니티 참여',
  'landing.benefits.community.desc': '전 세계 뷰티 애호가들과 소통하세요',
  'landing.benefits.learnMore': '플랫폼에 대해 자세히 알아보기',
  
  // Landing Page - Final CTA Section
  'landing.cta.title': '뷰티 여정을 시작할 준비가 되셨나요?',
  'landing.cta.subtitle': '뷰티 애호가 커뮤니티에 가입하고 오늘부터 놀라운 제품들을 발견해보세요.',
  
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
  
  // Landing Page - QR Code Section (Korean)
  'landing.qrcode.title': '빠른 캠페인 접근',
  'landing.qrcode.desc': 'QR 코드를 스캔하여 즉시 캠페인에 참여하세요',
  'landing.qrcode.step1': '휴대폰으로 QR 코드를 스캔하세요',
  'landing.qrcode.step2': '빠른 회원가입을 완료하세요',
  'landing.qrcode.step3': '즉시 제품 테스트를 시작하세요',
  'landing.qrcode.recruit': '빠른 모집',
  'landing.qrcode.secure': '안전한 과정',
  'landing.qrcode.instant': '즉시 접근',
  'landing.qrcode.global': '글로벌 네트워크',
  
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
  
  // Search and Filters (Korean)
  'search.placeholder.main': '캠페인, 브랜드, 제품을 검색하세요...',
  'search.filter.brandPlaceholder': '브랜드',
  'search.filter.regionPlaceholder': '지역',
  'search.filter.allBrands': '모든 브랜드',
  'search.filter.allRegions': '모든 지역',
  'search.filter.korea': '한국',
  'search.filter.asiaPacific': '아시아 태평양',
  'search.filter.global': '글로벌',
  'search.filter.northAmerica': '북미',
  'search.filter.europe': '유럽',
  'search.filter.allSkinTypes': '모든 피부 타입',
  'search.filter.dry': '건성',
  'search.filter.oily': '지성',
  'search.filter.combination': '복합성',
  'search.filter.normal': '중성',
  'search.filter.sensitive': '민감성',
  'search.filter.allCampaigns': '모든 캠페인',
  'search.filter.active': '활성',
  'search.filter.upcoming': '예정',
  'search.filter.paused': '일시중지',
  'search.filter.completed': '완료',
  'search.filter.allCategories': '모든 카테고리',
  'search.filter.skincare': '스킨케어',
  'search.filter.makeup': '메이크업',
  'search.label.search': '검색',
  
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
  'crew.shipping.addressAccuracy': '주소가 정확한지 확인해 주세요 - 이 주소로 제품 샘플을 배송합니다!',
  'crew.status.shipping': '제품 배송 예정...',
  'crew.profile.update': '프로필 업데이트',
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
  'community.form.selectCategory': '카테고리 선택',
  'community.time.justNow': '방금 전',
  'community.time.hoursAgo': '시간 전',
  'community.buttons.posting': '게시 중...',
  'community.buttons.reply': '답글',
  'community.form.titlePlaceholder': '궁금한 점이나 주제가 있으신가요?',
  'community.form.contentPlaceholder': '생각, 경험, 질문을 공유해 주세요...',
  'community.form.tagsPlaceholder': '여드름, 루틴, 겨울스킨케어',
  'community.comment.placeholder': '생각이나 조언을 공유해 주세요...',
  
  // Gamification Dashboard
  'gamification.title': '리워드 및 업적',
  'gamification.subtitle': 'VeriCrew에 기여하면서 진행 상황을 추적하고, 포인트를 얻고, 업적을 달성하세요',
  'gamification.totalPoints': '포인트',
  'gamification.progressTo': '다음 단계까지 진행률',
  'gamification.pointsToGo': '포인트 남음!',
  'gamification.currentStreak': '현재 연속 기록',
  'gamification.longestStreak': '최장 연속 기록',
  'gamification.bestStreak': '최고 연속 기록',
  'gamification.days': '일',
  'gamification.recentActivity': '최근 활동',
  'gamification.achievements': '업적',
  'gamification.noAchievements': '아직 업적이 없습니다',
  'gamification.achievementsDesc': '활동을 완료하여 업적을 달성하세요',
  'gamification.noActivity': '최근 활동이 없습니다',
  'gamification.activityDesc': '최근 포인트와 활동이 여기에 표시됩니다',
  'gamification.leaderboard': '리더보드',
  'gamification.points.profileCompleted': '프로필 완성',
  'gamification.points.reviewSubmitted': '리뷰 제출',
  'gamification.points.communityPost': '커뮤니티 게시글',
  'gamification.points.communityComment': '커뮤니티 댓글',
  'gamification.points.dailyLogin': '일일 로그인',
  'gamification.points.achievementEarned': '업적 달성',
  
  // Landing Page - New Keys
  'landing.problem.subtitle': '우리는 이 문제를 해결하기 위해 태어났습니다',
  'landing.problem.brands.title': '브랜드의 고민',
  'landing.problem.brands.quote': '수많은 돈을 써도, 우리 제품을 정말 사랑해 줄 진성 고객의 목소리를 듣기 어렵습니다.',
  'landing.problem.consumers.title': '소비자의 고민',
  'landing.problem.consumers.quote': '넘쳐나는 광고성 리뷰 속에서, 어떤 정보가 진짜인지 믿을 수 없어 지쳤습니다.',
  'landing.solution.subtitle': 'AI 매칭과 신뢰도 계약으로 완전히 새로운 경험을 제공합니다',
  'landing.solution.ai.title': '① AI 매칭 에이전트',
  'landing.solution.ai.desc': '당신의 프로필을 완벽하게 이해하고, 인생 캠페인을 찾아주는 개인 매니저',
  'landing.solution.verry.title': '② \'베리 씨앗\' 서약 시스템',
  'landing.solution.verry.desc': '단순한 리뷰가 아닌, \'신뢰\'를 건 약속. 당신의 책임감을 아름다운 성장으로 증명하세요',
  'landing.solution.rewards.title': '③ 신뢰도 기반 보상',
  'landing.solution.rewards.desc': '진솔한 기여는 더 큰 명예와 기회로 돌아오는 곳. 당신의 영향력이 곧 자산이 됩니다',
  'landing.how.subtitle': '가입부터 보상까지, 누구나 쉽게 이해할 수 있는 과정',
  'landing.how.step1.title': '1. 상세 프로필 등록',
  'landing.how.step1.desc': '당신의 뷰티 DNA를 알려주세요',
  'landing.how.step2.title': '2. AI 캠페인 매칭',
  'landing.how.step2.desc': '에이전트가 당신을 위한 기회를 찾아옵니다',
  'landing.how.step3.title': '3. \'베리 씨앗\' 서약',
  'landing.how.step3.desc': '당신의 신뢰를 약속하고 캠페인에 참여하세요',
  'landing.how.step4.title': '4. 성장 및 보상',
  'landing.how.step4.desc': '리뷰를 제출하고, 당신의 영향력을 키워나가세요!',
  'landing.finalCta.subtitle': '진정한 뷰티 인플루언서가 되어, 브랜드와 소비자 모두에게 신뢰받는 목소리가 되어보세요.',
  'landing.finalCta.button': '지금 바로 당신의 영향력 증명하기',
  'landing.finalCta.feature1': '완전 무료 가입',
  'landing.finalCta.feature2': '언제든지 탈퇴 가능',
  'landing.finalCta.feature3': '즉시 매칭 시작',
  'landing.hero.badge': '🔥 가장 영향력 있는 뷰티 크루',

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
  'global.beautyProductPlatform': '뷰티 제품 테스트 플랫폼',
  'global.activeCampaigns': '활성 캠페인',
  'global.partnerBrands': '파트너 브랜드',
  'global.reviewsCreated': '생성된 리뷰',
  'global.globalCommunity': '글로벌 커뮤니티',
  'global.authenticReviews': '인증된 리뷰만',
  'global.beautyJourney': '뷰티 여정?',
  
  // 🏢 Admin Panel - Common Actions & Buttons  
  'admin.buttons.create': '생성',

  // 🏢 Admin Panel - Tabs
  'admin.tabs.crew': '크루',
  'admin.tabs.products': '제품',
  'admin.tabs.brands': '브랜드',
  'admin.tabs.campaigns': '캠페인',
  'admin.tabs.assignments': '배정',
  'admin.tabs.results': '결과',
  'admin.tabs.qrcodes': 'QR 코드',
  'admin.tabs.reports': '리포트',
  'admin.tabs.analytics': '분석',
  'admin.tabs.admins': '관리자',
  'admin.tabs.metricsTest': '메트릭 테스트',
  'admin.tabs.realtime': '실시간',
  'admin.tabs.websocketTest': 'WebSocket 테스트',

  // 🏢 Admin Panel - QR Codes
  'admin.qr.generatedTitle': '생성된 QR 코드',
  'admin.qr.generatedDesc': 'QR 코드가 성공적으로 생성되었습니다.',

  // 🏢 Admin Panel - Product Management
  'admin.product.createTitle': '새 제품 생성',
  'admin.product.createDescription': '새로운 K-뷰티 제품을 등록합니다.',
  'admin.product.namePlaceholder': '제품명을 입력하세요',
  'admin.product.brandPlaceholder': '브랜드를 선택하세요',
  'admin.product.categoryPlaceholder': '카테고리를 선택하세요',
  'admin.product.descriptionPlaceholder': '제품 설명을 입력하세요',
  'admin.product.imagePlaceholder': '제품 이미지 URL을 입력하세요',

  // 🏷️ Product Categories
  'product.category.skincare': '스킨케어',
  'product.category.makeup': '메이크업',
  'product.category.haircare': '헤어케어',
  'product.category.bodycare': '바디케어',

  // 🏢 Admin Panel - Brand Management
  'admin.brand.createTitle': '새 브랜드 생성',
  'admin.brand.createDescription': '새로운 K-뷰티 브랜드를 등록합니다.',
  'admin.brand.namePlaceholder': '브랜드명을 입력하세요',
  'admin.brand.descriptionPlaceholder': '브랜드 설명을 입력하세요',
  'admin.brand.logoPlaceholder': '브랜드 로고 URL을 입력하세요',
  'admin.brand.websitePlaceholder': '브랜드 웹사이트 URL을 입력하세요',
  'admin.brand.countryPlaceholder': '국가를 선택하세요',

  // 🌍 Brand Countries
  'brand.countries.southKorea': '대한민국',

  // 🏢 Admin Panel - Crew Management
  'admin.crew.title': '크루 관리',
  'admin.filters.allCountries': '모든 국가',
  'admin.filters.allSkinTypes': '모든 피부 타입',

  // 🧴 Admin Crew - Skin Types
  'admin.crew.skinTypes.dry': '건성',
  'admin.crew.skinTypes.oily': '지성',
  'admin.crew.skinTypes.combination': '복합성',
  'admin.crew.skinTypes.sensitive': '민감성',

  // 📊 Admin Crew - Table Headers
  'admin.crew.tableHeaders.member': '멤버',
  'admin.crew.tableHeaders.location': '위치',
  'admin.crew.tableHeaders.skinType': '피부 타입',
  'admin.crew.tableHeaders.concerns': '관심사',
  'admin.crew.tableHeaders.status': '상태',
  'admin.crew.tableHeaders.actions': '액션',

  // ⚡ Admin Crew - Actions
  'admin.crew.actions.grant': '권한 부여',
  'admin.crew.actions.ban': '차단',
  'admin.crew.actions.revoke': '권한 철회',
  'admin.crew.status.admin': '관리자',

  // 🏢 Admin Panel - Campaign Management
  'admin.campaign.title': '캠페인',
  'admin.campaign.create': '캠페인 생성',
  'admin.campaign.edit': '캠페인 수정',
  'admin.campaign.delete': '삭제',
  'admin.campaign.nocampaigns': '캠페인이 없습니다',
  'admin.campaign.createNew': '새 캠페인 생성',
  'admin.campaign.editTitle': '캠페인 수정',
  'admin.campaign.createTitle': '새 캠페인 생성',
  'admin.campaign.createDescription': '새로운 캠페인을 생성하기 위해 세부 정보를 입력하세요.',
  'admin.campaign.editDescription': '아래에서 캠페인 정보를 업데이트하세요.',
  
  // Campaign Form Fields
  'admin.campaign.name': '캠페인명',
  'admin.campaign.namePlaceholder': '캠페인명을 입력하세요',
  'admin.campaign.description': '설명',
  'admin.campaign.descriptionPlaceholder': '캠페인 설명을 입력하세요',
  'admin.campaign.brand': '브랜드',
  'admin.campaign.selectBrand': '브랜드를 선택하세요',
  'admin.campaign.product': '제품',
  'admin.campaign.selectProduct': '제품을 선택하세요',
  'admin.campaign.region': '지역',
  'admin.campaign.regionPlaceholder': '지역을 입력하세요',
  'admin.campaign.slotsTotal': '총 슬롯 수',
  'admin.campaign.testingPeriodDays': '테스트 기간 (일)',
  'admin.campaign.applicationStart': '지원 시작 날짜',
  'admin.campaign.applicationEnd': '지원 종료 날짜',
  'admin.campaign.bannerImageUrl': '배너 이미지 URL',
  'admin.campaign.bannerImagePlaceholder': '배너 이미지 URL을 입력하세요',
  'admin.campaign.internalNotes': '내부 메모',
  'admin.campaign.internalNotesPlaceholder': '관리자 전용 내부 메모',
  'admin.campaign.perks': '캠페인 혜택',
  'admin.campaign.perksPlaceholder': '혜택 추가',
  'admin.campaign.addPerk': '혜택 추가',

  // Premium Campaign Features
  'admin.campaign.isPremium': '프리미엄 캠페인',
  'admin.campaign.isPremiumDescription': '이 캠페인에 대한 자격 요건을 활성화합니다',
  'admin.campaign.premiumSettings': '프리미엄 캠페인 설정',
  'admin.campaign.requiredTier': '필요한 최소 등급',
  'admin.campaign.requiredTierDescription': '참여에 필요한 최소 등급 레벨을 선택하세요',
  'admin.campaign.selectRequiredTier': '최소 등급 선택',
  'admin.campaign.noTierRequired': '등급 요건 없음',
  'admin.campaign.requiredVerry': '필요한 최소 Verry 포인트',
  'admin.campaign.requiredVerryDescription': '참여에 필요한 최소 포인트를 입력하세요 (요건이 없으면 0)',

  // Campaign Actions  
  'admin.campaign.save': '캠페인 저장',
  'admin.campaign.saving': '저장 중...',
  'admin.campaign.cancel': '취소',
  'admin.campaign.confirmDelete': '정말로 이 캠페인을 삭제하시겠습니까?',
  'admin.campaign.deleteConfirmation': '이 작업은 되돌릴 수 없습니다.',
  
  // About Page - 소개 페이지
  'about.hero.title': 'VeriCrew 소개',
  'about.hero.tagline': '제품에서 친구까지',
  'about.hero.subtitle': '혁신적인 K-뷰티 브랜드와 열정적인 글로벌 소비자를 연결하여 진정한 시장 성공을 이끄는 authentic connections을 만듭니다.',
  
  // Problem Section - 문제점
  'about.problem.title': 'K-뷰티 시장의 신뢰 위기',
  'about.problem.subtitle': 'K-뷰티에 대한 글로벌 사랑에도 불구하고, 브랜드들은 진정한 시장 검증에 상당한 장벽을 직면하고 있습니다',
  'about.problem.stat1.number': '90%',
  'about.problem.stat1.text': '신규 시장 제품 실패율',
  'about.problem.stat2.number': '67%',
  'about.problem.stat2.text': '문화적 단절 문제',
  'about.problem.stat3.number': '0',
  'about.problem.stat3.text': '신뢰할 수 있는 출시 전 데이터',
  'about.problem.stat4.number': '$2.3M',
  'about.problem.stat4.text': '제품 출시 실패 평균 비용',
  
  // Solution Section - 해결책
  'about.solution.title': '우리의 약속',
  'about.solution.subtitle': 'VeriCrew는 당신의 나침반이지, 확성기가 아닙니다',
  'about.solution.desc': '우리는 단순히 메시지를 증폭시키는 것이 아니라 정확성과 진정성으로 올바른 청중에게 안내합니다. 글로벌 뷰티 애호가 네트워크를 통해 새로운 시장을 자신 있게 탐색할 수 있도록 돕는 진정한 인사이트를 제공합니다.',
  'about.solution.feature1.title': '진정한 검증',
  'about.solution.feature1.desc': '타겟 시장의 실제 사용자로부터 받는 진짜 피드백',
  'about.solution.feature2.title': '문화적 인텔리전스',
  'about.solution.feature2.desc': '지역 뷰티 선호도와 트렌드에 대한 깊은 이해',
  'about.solution.feature3.title': '데이터 기반 인사이트',
  'about.solution.feature3.desc': '시장 전략을 수립하는 데 도움이 되는 실행 가능한 분석',
  
  // For Brands Section - 브랜드를 위한
  'about.brands.title': '브랜드를 위한',
  'about.brands.subtitle': '실제 사용자 인사이트로 제품 개발을 혁신하세요',
  'about.brands.benefit1.title': '위험 감소',
  'about.brands.benefit1.desc': '진정한 사용자 피드백으로 대규모 투자 전에 제품을 검증하세요',
  'about.brands.benefit2.title': '글로벌 확장',
  'about.brands.benefit2.desc': '다양한 시장에 접근하고 문화적 선호도를 이해하세요',
  'about.brands.benefit3.title': '진정한 콘텐츠 제작',
  'about.brands.benefit3.desc': '전환율을 높이는 진정한 리뷰와 사용자 제작 콘텐츠를 생성하세요',
  'about.brands.benefit4.title': '커뮤니티 구축',
  'about.brands.benefit4.desc': '가장 열정적인 고객들과 지속적인 관계를 구축하세요',
  
  // For Crew Section - 크루를 위한
  'about.crew.title': '크루를 위한',
  'about.crew.subtitle': '뷰티 여정을 발견하고, 테스트하고, 공유하세요',
  'about.crew.benefit1.title': '독점 액세스',
  'about.crew.benefit1.desc': '시장 출시 전 최신 K-뷰티 혁신에 먼저 접근하세요',
  'about.crew.benefit2.title': '보상 획득',
  'about.crew.benefit2.desc': '정직한 리뷰와 고품질 콘텐츠 제작에 대한 보상을 받으세요',
  'about.crew.benefit3.title': '커뮤니티 참여',
  'about.crew.benefit3.desc': '전 세계 뷰티 애호가들과 연결하세요',
  'about.crew.benefit4.title': '영향력 행사',
  'about.crew.benefit4.desc': '제품 개발에 영향을 주고 브랜드가 더 나은 제품을 만들도록 도우세요',
  
  // CTA Section - 행동 유도
  'about.cta.title': 'VeriCrew 혁명에 동참할 준비가 되셨나요?',
  'about.cta.subtitle': '다음 큰 아이디어를 검증하려는 브랜드든, 놀라운 제품을 발견할 준비가 된 뷰티 애호가든, VeriCrew가 여러분의 플랫폼입니다.',
  'about.cta.brands': '브랜드 협력하기',
  'about.cta.crew': '크루로 합류하기',
  
  // SEO Meta Tags - SEO 메타 태그
  'seo.about.title': 'VeriCrew 소개 - K-뷰티 제품 테스팅 플랫폼',
  'seo.about.description': 'VeriCrew가 K-뷰티 브랜드를 글로벌 소비자와 연결하여 진정한 제품 검증과 시장 성공을 달성하는 방법을 알아보세요.',
  'seo.crew.title': 'VeriCrew 크루 대시보드 - K-뷰티 제품 테스팅',
  'seo.crew.description': 'VeriCrew 크루 대시보드에서 캠페인 참여, 제품 테스트 진행 상황을 추적하고 리뷰를 제출하세요.',

  // WebSocket - 연결 상태
  'websocket.reconnecting.title': '재연결 중...',
  'websocket.reconnecting.desc': '연결을 복구하려고 시도 중입니다',
  'websocket.reconnected.title': '연결됨',
  'websocket.reconnected.desc': '연결이 성공적으로 복구되었습니다',
  'websocket.error.title': '연결 오류',
  'websocket.error.desc': '연결을 설정할 수 없습니다',

  // Admin Invitation - 관리자 초대 관련
  'admin.invitation.title': '캠페인 초대 생성됨',
  'admin.invitation.description': '사용자를 캠페인에 초대하려면 이 링크를 공유하세요',
  'admin.invitation.linkLabel': '초대 링크',
  'admin.invitation.expires': '7일 후 만료',

  // Success Messages - 성공 메시지
  'msg.campaignCreateSuccess.title': '성공',
  'msg.campaignCreateSuccess.desc': '캠페인이 성공적으로 생성되었습니다!',
};

const dictionaries = {
  en: enDict,
  ko: koDict,
};

// 🎯 TypeScript Type Safety Enhancement
type TranslationKey = keyof typeof enDict;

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

  // Template formatter for parameter interpolation
  const formatTemplate = (template: string, params: Record<string, any> = {}): string => {
    // Safety check: ensure template is a string
    if (typeof template !== 'string') {
      console.warn(`[i18n] formatTemplate received non-string template:`, template);
      return String(template || '');
    }
    
    return template.replace(/\{(\w+)\}/g, (match, paramName) => {
      return params[paramName] !== undefined ? String(params[paramName]) : match;
    });
  };

  // 🔍 Enhanced translation function with missing key tracking
  const translate = (
    key: string, 
    params?: Record<string, any>, 
    fallback?: string
  ): string => {
    const dict = dictionaries[language];
    const translation = dict[key as keyof typeof dict];
    
    // 🚨 Missing Key Tracking (Development Only)
    if (!translation && missingKeyTracker.log) {
      missingKeyTracker.missingKeys.add(key);
      
      // Console warning with helpful context
      console.warn(`[i18n] Missing translation key: "${key}" for language "${language}"`);
      
      // Show area-based suggestion if available
      const area = key.split('.')[0];
      if (area && !key.includes('.')) {
        console.info(`[i18n] Consider using structured key format: "${area}.section.${key}"`);
      }
    }
    
    const template = translation || fallback || key;
    
    // Ensure template is a string
    const safeTemplate = typeof template === 'string' ? template : String(template || key);
    
    // Only call formatTemplate if params is provided and has actual properties
    return params && Object.keys(params).length > 0 ? formatTemplate(safeTemplate, params) : safeTemplate;
  };

  // Keep the original t function as an alias for backward compatibility
  const t = translate;

  // Set initial document language
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: t as TranslationFunction }}>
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

// 🔧 Development Tools: Global i18n Report Function
if (import.meta.env.DEV) {
  // Expose global function for developers
  (window as any).getI18nReport = () => {
    const report = missingKeyTracker.report();
    
    console.group('🌍 VeriCrew i18n Coverage Report');
    console.log(`📊 Total missing keys: ${report.total}`);
    console.log('📂 Missing keys by area:', report.byArea);
    
    if (report.suggestions.length > 0) {
      console.log('💡 Suggestions:', report.suggestions);
    }
    
    console.log('📋 All missing keys:', report.keys);
    console.groupEnd();
    
    return report;
  };
  
  // Expose function to clear tracking data
  (window as any).clearI18nReport = () => {
    missingKeyTracker.missingKeys.clear();
    console.log('🧹 i18n tracking data cleared');
  };
  
  // Welcome message for developers
  console.log('🌍 VeriCrew i18n tracker enabled!');
  console.log('📋 Run getI18nReport() to see missing translation keys');
  console.log('🧹 Run clearI18nReport() to clear tracking data');
}

// 📤 Export missing key tracker for programmatic access
export const getI18nMissingKeys = () => {
  if (import.meta.env.DEV) {
    return missingKeyTracker.report();
  }
  return { total: 0, keys: [], byArea: {}, suggestions: [] };
};

// 🎯 Export type for enhanced type safety in components
export type { TranslationKey };