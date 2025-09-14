import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { Globe } from "lucide-react";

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
      <Globe className="h-4 w-4 mr-2" />
      {language === 'en' ? '한국어' : 'English'}
    </Button>
  );
}