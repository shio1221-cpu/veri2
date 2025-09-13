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
      size="sm"
      onClick={toggleLanguage}
      className="flex items-center space-x-2"
      data-testid="button-language-toggle"
      title={language === 'en' ? 'Switch to Korean' : 'Switch to English'}
    >
      <Globe className="h-4 w-4" />
      <span className="text-sm font-medium">
        {language === 'en' ? '한국어' : 'English'}
      </span>
    </Button>
  );
}