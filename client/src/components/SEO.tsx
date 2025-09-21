import { Helmet } from 'react-helmet-async';
import ogImage from '@assets/stock_images/modern_k-beauty_skin_3b9a8cb8.jpg';

interface SEOProps {
  title?: string;
  description?: string;
  imageUrl?: string;
  url?: string;
  type?: string;
  siteName?: string;
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    section?: string;
    tags?: string[];
  };
}

export function SEO({
  title = "VeriCrew - K-Beauty 제품 검증 플랫폼",
  description = "VeriCrew는 K-Beauty 브랜드와 글로벌 뷰티 프로슈머를 연결하는 제품 검증 플랫폼입니다. 진정성 있는 리뷰를 통해 브랜드는 글로벌 시장 성공을, 크루는 최신 K-Beauty 제품을 경험할 수 있습니다.",
  imageUrl = ogImage,
  url = '',
  type = "website",
  siteName = "VeriCrew",
  article
}: SEOProps) {
  // Client-side에서만 window 객체에 접근
  const getClientUrl = () => {
    if (typeof window !== 'undefined') {
      return url || window.location.href;
    }
    return url || '';
  };

  const getClientOrigin = () => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return '';
  };

  // 절대 URL로 변환 (SSR 안전)
  const absoluteImageUrl = imageUrl && imageUrl.startsWith('http') 
    ? imageUrl 
    : `${getClientOrigin()}${imageUrl || ''}`;

  const absoluteUrl = getClientUrl().startsWith('http') 
    ? getClientUrl() 
    : `${getClientOrigin()}${getClientUrl()}`;

  return (
    <Helmet>
      {/* 기본 Meta 태그 */}
      <title>{title}</title>
      <meta name="description" content={description} />
      {absoluteUrl && <link rel="canonical" href={absoluteUrl} />}
      
      {/* Open Graph (Facebook, LinkedIn, 카카오톡 등) */}
      {absoluteUrl && <meta property="og:url" content={absoluteUrl} />}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {absoluteImageUrl && <meta property="og:image" content={absoluteImageUrl} />}
      {absoluteImageUrl && <meta property="og:image:secure_url" content={absoluteImageUrl} />}
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={`${title} - VeriCrew K-Beauty 플랫폼`} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:locale" content="ko_KR" />
      <meta property="og:locale:alternate" content="en_US" />
      
      {/* 카카오톡 전용 메타 태그 */}
      <meta name="keywords" content="K-Beauty, 화장품, 리뷰, 뷰티, 스킨케어, 메이크업, 검증, 크루, 브랜드" />
      
      {/* Article 타입 전용 메타 태그 */}
      {article && type === 'article' && (
        <>
          {article.publishedTime && <meta property="article:published_time" content={article.publishedTime} />}
          {article.modifiedTime && <meta property="article:modified_time" content={article.modifiedTime} />}
          {article.author && <meta property="article:author" content={article.author} />}
          {article.section && <meta property="article:section" content={article.section} />}
          {article.tags && article.tags.map(tag => (
            <meta key={tag} property="article:tag" content={tag} />
          ))}
        </>
      )}
      
      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {absoluteImageUrl && <meta name="twitter:image" content={absoluteImageUrl} />}
      <meta name="twitter:image:alt" content={`${title} - VeriCrew K-Beauty 플랫폼`} />
      
      {/* 추가 SEO 태그 */}
      <meta name="robots" content="index, follow" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="theme-color" content="#7c3aed" />
      <meta name="application-name" content="VeriCrew" />
      <meta name="apple-mobile-web-app-title" content="VeriCrew" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      
      {/* 모바일 최적화 */}
      <meta name="format-detection" content="telephone=no" />
      <meta name="mobile-web-app-capable" content="yes" />
    </Helmet>
  );
}