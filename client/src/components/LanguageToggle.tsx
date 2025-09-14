import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

export default function LanguageToggle() {
  const { language, setLanguage } = useTranslation();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ko' : 'en');
  };

  return (
    <Button
      variant="ghost"
      onClick={toggleLanguage}
      className="flex items-center justify-center"
      data-testid="button-language-toggle"
      title={language === 'en' ? 'Switch to Korean' : 'Switch to English'}
    >
      <i className="fas fa-globe mr-2"></i>
      {language === 'en' ? '한국어' : 'English'}
    </Button>
  );
}