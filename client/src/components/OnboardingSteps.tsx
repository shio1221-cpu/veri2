import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSetupSchema, type ProfileSetup } from "@shared/schema";
import { HelpCircle } from "lucide-react";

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
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>([]);

  const form = useForm<ProfileSetup>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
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
          {currentStep > 1 ? <i className="fas fa-check"></i> : "1"}
        </div>
        <div className={`w-12 h-1 ${currentStep > 1 ? "bg-accent" : "bg-muted"}`}></div>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          currentStep === 2 ? "bg-primary text-primary-foreground" : 
          currentStep > 2 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
        }`} data-testid="progress-step-2">
          {currentStep > 2 ? <i className="fas fa-check"></i> : "2"}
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
            <h2 className="text-3xl font-bold text-foreground mb-2" data-testid="text-step-title">Join VeriCrew</h2>
            <p className="text-muted-foreground" data-testid="text-step-description">Start your journey as a beauty product reviewer</p>
          </div>
          
          <ProgressIndicator />

          <div className="space-y-6">
            <div>
              <Label htmlFor="email" data-testid="label-email">Email Address</Label>
              <Input 
                id="email"
                type="email" 
                placeholder="Enter your email"
                data-testid="input-email"
              />
            </div>
            
            <div>
              <Label htmlFor="password" data-testid="label-password">Password</Label>
              <Input 
                id="password"
                type="password" 
                placeholder="Create a password"
                data-testid="input-password"
              />
            </div>
            
            <div className="text-center">
              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-card text-muted-foreground">Or continue with</span>
                </div>
              </div>
              
              <Button 
                type="button" 
                variant="outline"
                className="w-full mb-4"
                onClick={onGoogleLogin}
                data-testid="button-google-login"
              >
                <i className="fab fa-google mr-3"></i>
                Continue with Google
              </Button>
            </div>
            
            <Button 
              className="w-full bg-primary text-primary-foreground"
              data-testid="button-create-account"
            >
              Create Account
            </Button>
            
            <div className="text-center">
              <p className="text-sm text-muted-foreground" data-testid="text-terms">
                By signing up, you agree to our Terms & Privacy Policy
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
            <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-step-title">Complete Your Profile</h2>
            <p className="text-muted-foreground" data-testid="text-step-description">Help us personalize your experience</p>
          </div>
          
          <ProgressIndicator />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <Label data-testid="label-skin-type">Primary Skin Type</Label>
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
                    <span className="text-sm capitalize">{type}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <Label data-testid="label-skin-concerns" className="text-lg font-semibold">Primary Skin Concerns</Label>
              <p className="text-sm text-muted-foreground mt-2 mb-4">
                Select up to 3 of your primary skin concerns. This helps us recommend the best products for you!
              </p>
              <TooltipProvider>
                <div className="space-y-2">
                  {[
                    { value: "acne", label: "Acne / Breakouts", tooltip: "For pimples, whiteheads, or frequent blemishes." },
                    { value: "pores", label: "Pores / Blackheads", tooltip: "For enlarged pores or clogged pores that appear as black dots, often on the nose and chin." },
                    { value: "wrinkles", label: "Wrinkles / Fine Lines", tooltip: "For visible lines on the skin, often around the eyes and mouth." },
                    { value: "firmness", label: "Loss of Firmness / Elasticity", tooltip: "When skin feels less bouncy or firm, and pillow marks tend to stay longer." },
                    { value: "pigmentation", label: "Dark Spots / Blemishes", tooltip: "For post-acne marks, sun spots, or any kind of hyperpigmentation." },
                    { value: "redness", label: "Redness", tooltip: "For skin that often looks flushed or has persistent red patches." },
                    { value: "dullness", label: "Dullness / Lack of Radiance", tooltip: "When skin looks tired, lacks a healthy glow, and appears lackluster." },
                    { value: "texture", label: "Uneven Skin Tone / Texture", tooltip: "When skin color is blotchy or the surface feels rough and bumpy." },
                    { value: "dehydration", label: "Dehydration / Dry Patches", tooltip: "When skin feels tight on the inside, even if oily on the surface, or has flaky spots." },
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
                <Label htmlFor="birthYear" data-testid="label-birth-year">Birth Year</Label>
                <Input
                  id="birthYear"
                  type="number"
                  placeholder="1990"
                  min="1920"
                  max="2010"
                  {...form.register("birthYear", { valueAsNumber: true })}
                  data-testid="input-birth-year"
                />
              </div>
              <div>
                <Label htmlFor="birthMonth" data-testid="label-birth-month">Birth Month</Label>
                <Input
                  id="birthMonth"
                  type="number"
                  placeholder="12"
                  min="1"
                  max="12"
                  {...form.register("birthMonth", { valueAsNumber: true })}
                  data-testid="input-birth-month"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="country" data-testid="label-country">Country</Label>
              <Input
                id="country"
                placeholder="South Korea, Brazil, France..."
                {...form.register("country")}
                data-testid="input-country"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="state" data-testid="label-region">Region / State / Province</Label>
                <Input
                  id="state"
                  placeholder="Gyeonggi-do, Ontario, Queensland..."
                  {...form.register("state")}
                  data-testid="input-region"
                />
              </div>
              <div>
                <Label htmlFor="city" data-testid="label-city">City</Label>
                <Input
                  id="city"
                  placeholder="Seoul, São Paulo, Berlin..."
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
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Saving...
                  </>
                ) : (
                  "Continue"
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
            <i className="fas fa-check text-2xl" data-testid="icon-success"></i>
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-step-title">Welcome to VeriCrew!</h2>
          <p className="text-muted-foreground" data-testid="text-step-description">You're all set to start receiving campaign invitations</p>
        </div>
        
        <ProgressIndicator />

        <div className="space-y-6">
          <Card className="bg-muted/50">
            <CardContent className="p-6">
              <h3 className="font-semibold text-foreground mb-3" data-testid="text-what-next">What happens next?</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center" data-testid="text-step-email">
                  <i className="fas fa-envelope text-secondary mr-3"></i>
                  We'll send you campaign invitations via email
                </li>
                <li className="flex items-center" data-testid="text-step-dashboard">
                  <i className="fas fa-user-check text-secondary mr-3"></i>
                  Check your dashboard for assigned campaigns
                </li>
                <li className="flex items-center" data-testid="text-step-reviews">
                  <i className="fas fa-star text-secondary mr-3"></i>
                  Test products and submit authentic reviews
                </li>
              </ul>
            </CardContent>
          </Card>
          
          <Button 
            onClick={onGoToDashboard}
            className="w-full bg-primary text-primary-foreground"
            data-testid="button-go-dashboard"
          >
            Go to My Dashboard
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
