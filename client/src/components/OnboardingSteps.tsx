import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ImageUpload } from "@/components/ui/image-upload";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSetupSchema, type ProfileSetup } from "@shared/schema";
import { HelpCircle, Check, Loader2, Mail, UserCheck, Star } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface OnboardingStepsProps {
  currentStep: number;
  onProfileSetup: (data: ProfileSetup) => void;
  onGoogleLogin: () => void;
  onGoToDashboard: () => void;
  isLoading: boolean;
}

export default function OnboardingSteps({
  currentStep,
  onProfileSetup,
  onGoogleLogin,
  onGoToDashboard,
  isLoading,
}: OnboardingStepsProps) {
  const { t } = useTranslation();
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>([]);

  const form = useForm<ProfileSetup>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      profileImageUrl: "",
      skinType: "normal",
      skinConcerns: [],
      state: "",
      city: "",
    },
  });

  const handleConcernChange = (concern: string) => {
    setSelectedConcerns(prev => {
      let newConcerns;
      if (prev.includes(concern)) {
        newConcerns = prev.filter(c => c !== concern);
      } else if (prev.length < 3) {
        newConcerns = [...prev, concern];
      } else {
        return prev; // Don't allow more than 3
      }
      form.setValue("skinConcerns", newConcerns as any);
      return newConcerns;
    });
  };

  const onSubmit = (data: ProfileSetup) => {
    onProfileSetup(data);
  };

  const ProgressIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center space-x-4">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          currentStep >= 1 ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
        }`} data-testid="progress-step-1">
          {currentStep > 1 ? <Check className="h-4 w-4" /> : "1"}
        </div>
        <div className={`w-12 h-1 ${currentStep > 1 ? "bg-accent" : "bg-muted"}`}></div>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          currentStep === 2 ? "bg-primary text-primary-foreground" : 
          currentStep > 2 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
        }`} data-testid="progress-step-2">
          {currentStep > 2 ? <Check className="h-4 w-4" /> : "2"}
        </div>
        <div className={`w-12 h-1 ${currentStep > 2 ? "bg-accent" : "bg-muted"}`}></div>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          currentStep === 3 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        }`} data-testid="progress-step-3">
          3
        </div>
      </div>
    </div>
  );

  // Step 1: Account Creation (shown only for new users)
  if (currentStep === 1) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-foreground mb-2" data-testid="text-step-title">{t('onboarding.step1.title')}</h2>
            <p className="text-muted-foreground" data-testid="text-step-description">{t('onboarding.step1.subtitle')}</p>
          </div>
          
          <ProgressIndicator />

          <div className="space-y-6">
            <div>
              <Label htmlFor="email" data-testid="label-email">{t('onboarding.form.email')}</Label>
              <Input 
                id="email"
                type="email" 
                placeholder={t('onboarding.placeholders.email')}
                data-testid="input-email"
              />
            </div>
            
            <div>
              <Label htmlFor="password" data-testid="label-password">{t('onboarding.form.password')}</Label>
              <Input 
                id="password"
                type="password" 
                placeholder={t('onboarding.placeholders.password')}
                data-testid="input-password"
              />
            </div>
            
            <div className="text-center">
              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-card text-muted-foreground">{t('onboarding.actions.orContinueWith')}</span>
                </div>
              </div>
              
              <Button 
                type="button" 
                variant="outline"
                className="w-full mb-4"
                onClick={onGoogleLogin}
                data-testid="button-google-login"
              >
{t('onboarding.actions.googleLogin')}
              </Button>
            </div>
            
            <Button 
              className="w-full bg-primary text-primary-foreground"
              data-testid="button-create-account"
            >
{t('onboarding.actions.createAccount')}
            </Button>
            
            <div className="text-center">
              <p className="text-sm text-muted-foreground" data-testid="text-terms">
{t('onboarding.actions.terms')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Step 2: Profile Setup
  if (currentStep === 2) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-step-title">{t('onboarding.step2.title')}</h2>
            <p className="text-muted-foreground" data-testid="text-step-description">{t('onboarding.step2.subtitle')}</p>
          </div>
          
          <ProgressIndicator />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <Label data-testid="label-profile-image">프로필 이미지</Label>
              <p className="text-sm text-muted-foreground mt-2 mb-4">
                선택사항입니다. 프로필 이미지를 업로드하여 개인화된 경험을 시작하세요.
              </p>
              <ImageUpload
                value={form.watch("profileImageUrl") || ""}
                onChange={(imageUrl) => form.setValue("profileImageUrl", imageUrl || "")}
                uploadOptions={{
                  folder: "profiles",
                  userId: undefined, // Firebase Auth UID가 자동으로 사용됨
                }}
                buttonText="프로필 이미지 선택"
                dragText="프로필 이미지를 드래그하거나 클릭하여 업로드하세요"
                previewSize="lg"
              />
            </div>

            <div>
              <Label data-testid="label-skin-type">{t('onboarding.form.skinTypeLabel')}</Label>
              <div className="grid grid-cols-2 gap-3 mt-3">
                {["dry", "oily", "combination", "normal", "sensitive"].map((type) => (
                  <label 
                    key={type}
                    className="flex items-center p-3 border border-input rounded-lg cursor-pointer hover:bg-muted/50"
                    data-testid={`option-skin-type-${type}`}
                  >
                    <input
                      type="radio"
                      {...form.register("skinType")}
                      value={type}
                      className="mr-3"
                    />
                    <span className="text-sm">{t(`onboarding.skincare.types.${type}.label`)}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <Label data-testid="label-skin-concerns" className="text-lg font-semibold">{t('onboarding.form.skinConcernsLabel')}</Label>
              <p className="text-sm text-muted-foreground mt-2 mb-4">
                {t('onboarding.form.skinConcernsDescription')}
              </p>
              <TooltipProvider>
                <div className="space-y-2">
                  {[
                    { value: "acne", label: t('onboarding.skincare.concerns.acne.label'), tooltip: t('onboarding.skincare.concerns.acne.tooltip') },
                    { value: "pores", label: t('onboarding.skincare.concerns.pores.label'), tooltip: t('onboarding.skincare.concerns.pores.tooltip') },
                    { value: "wrinkles", label: t('onboarding.skincare.concerns.wrinkles.label'), tooltip: t('onboarding.skincare.concerns.wrinkles.tooltip') },
                    { value: "firmness", label: t('onboarding.skincare.concerns.firmness.label'), tooltip: t('onboarding.skincare.concerns.firmness.tooltip') },
                    { value: "pigmentation", label: t('onboarding.skincare.concerns.pigmentation.label'), tooltip: t('onboarding.skincare.concerns.pigmentation.tooltip') },
                    { value: "redness", label: t('onboarding.skincare.concerns.redness.label'), tooltip: t('onboarding.skincare.concerns.redness.tooltip') },
                    { value: "dullness", label: t('onboarding.skincare.concerns.dullness.label'), tooltip: t('onboarding.skincare.concerns.dullness.tooltip') },
                    { value: "texture", label: t('onboarding.skincare.concerns.texture.label'), tooltip: t('onboarding.skincare.concerns.texture.tooltip') },
                    { value: "dehydration", label: t('onboarding.skincare.concerns.dehydration.label'), tooltip: t('onboarding.skincare.concerns.dehydration.tooltip') },
                  ].map((concern) => (
                    <label 
                      key={concern.value}
                      className="flex items-center p-3 border border-input rounded-lg cursor-pointer hover:bg-muted/50"
                      data-testid={`option-concern-${concern.value}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedConcerns.includes(concern.value)}
                        onChange={() => handleConcernChange(concern.value)}
                        className="mr-3"
                        disabled={!selectedConcerns.includes(concern.value) && selectedConcerns.length >= 3}
                      />
                      <span className="text-sm flex-1">{concern.label}</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="w-4 h-4 text-muted-foreground ml-2 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p>{concern.tooltip}</p>
                        </TooltipContent>
                      </Tooltip>
                    </label>
                  ))}
                </div>
              </TooltipProvider>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="birthYear" data-testid="label-birth-year">{t('onboarding.form.birthYear')}</Label>
                <Input
                  id="birthYear"
                  type="number"
                  placeholder={t('onboarding.placeholders.birthYear')}
                  min="1920"
                  max="2010"
                  {...form.register("birthYear", { valueAsNumber: true })}
                  data-testid="input-birth-year"
                />
              </div>
              <div>
                <Label htmlFor="birthMonth" data-testid="label-birth-month">{t('onboarding.form.birthMonth')}</Label>
                <Input
                  id="birthMonth"
                  type="number"
                  placeholder={t('onboarding.placeholders.birthMonth')}
                  min="1"
                  max="12"
                  {...form.register("birthMonth", { valueAsNumber: true })}
                  data-testid="input-birth-month"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="country" data-testid="label-country">{t('onboarding.form.country')}</Label>
              <Input
                id="country"
                placeholder={t('onboarding.placeholders.country')}
                {...form.register("country")}
                data-testid="input-country"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="state" data-testid="label-region">{t('onboarding.form.region')}</Label>
                <Input
                  id="state"
                  placeholder={t('onboarding.placeholders.region')}
                  {...form.register("state")}
                  data-testid="input-region"
                />
              </div>
              <div>
                <Label htmlFor="city" data-testid="label-city">{t('onboarding.form.city')}</Label>
                <Input
                  id="city"
                  placeholder={t('onboarding.placeholders.city')}
                  {...form.register("city")}
                  data-testid="input-city"
                />
              </div>
            </div>
            
            <div className="flex space-x-4">
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-primary text-primary-foreground"
                data-testid="button-continue"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t('common.saving')}
                  </>
                ) : (
                  t('onboarding.actions.continue')
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  // Step 3: Welcome & Completion
  return (
    <Card>
      <CardContent className="p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-accent text-accent-foreground rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8" data-testid="icon-success" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-step-title">{t('onboarding.step3.title')}</h2>
          <p className="text-muted-foreground" data-testid="text-step-description">{t('onboarding.step3.subtitle')}</p>
        </div>
        
        <ProgressIndicator />

        <div className="space-y-6">
          <Card className="bg-muted/50">
            <CardContent className="p-6">
              <h3 className="font-semibold text-foreground mb-3" data-testid="text-what-next">{t('onboarding.welcome.whatNext')}</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center" data-testid="text-step-email">
                  <Mail className="h-4 w-4 text-secondary mr-3" />
                  {t('onboarding.welcome.emailNotification')}
                </li>
                <li className="flex items-center" data-testid="text-step-dashboard">
                  <UserCheck className="h-4 w-4 text-secondary mr-3" />
                  {t('onboarding.welcome.checkDashboard')}
                </li>
                <li className="flex items-center" data-testid="text-step-reviews">
                  <Star className="h-4 w-4 text-secondary mr-3" />
                  {t('onboarding.welcome.submitReviews')}
                </li>
              </ul>
            </CardContent>
          </Card>
          
          <Button 
            onClick={onGoToDashboard}
            className="w-full bg-primary text-primary-foreground"
            data-testid="button-go-dashboard"
          >
{t('onboarding.actions.goToDashboard')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
