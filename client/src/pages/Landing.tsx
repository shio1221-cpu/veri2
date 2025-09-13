import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import logoImage from "@assets/11_1757763754936.png";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10">
      {/* Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <img src={logoImage} alt="VeriCrew" className="h-8" data-testid="brand-logo" />
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                onClick={handleLogin}
                className="bg-primary text-primary-foreground hover:opacity-90"
                data-testid="button-login"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-foreground mb-6" data-testid="text-hero-title">
            Validate Your K-Beauty Products with Real Users
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="text-hero-subtitle">
            VeriCrew connects promising K-beauty brands with global beauty enthusiasts to provide authentic reviews and user-generated content, moving from gut-feeling to data-driven decisions.
          </p>
          <Button 
            size="lg" 
            onClick={handleLogin}
            className="bg-primary text-primary-foreground hover:opacity-90 px-8 py-3 text-lg"
            data-testid="button-get-started"
          >
            Get Started
          </Button>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-users text-primary text-xl" data-testid="icon-authentic-reviews"></i>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-feature-title-1">
                  Authentic Reviews
                </h3>
                <p className="text-muted-foreground text-sm" data-testid="text-feature-desc-1">
                  Get honest feedback from verified beauty enthusiasts who value authenticity over follower count.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-camera text-secondary text-xl" data-testid="icon-ugc-content"></i>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-feature-title-2">
                  UGC Content
                </h3>
                <p className="text-muted-foreground text-sm" data-testid="text-feature-desc-2">
                  Collect high-quality user-generated content including before/after photos and application videos.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-chart-line text-accent text-xl" data-testid="icon-data-insights"></i>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-feature-title-3">
                  Data-Driven Insights
                </h3>
                <p className="text-muted-foreground text-sm" data-testid="text-feature-desc-3">
                  Transform subjective feedback into actionable insights for product development and marketing.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <Card className="bg-gradient-to-r from-primary/5 to-accent/5">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-foreground mb-4" data-testid="text-cta-title">
                Ready to Join VeriCrew?
              </h2>
              <p className="text-muted-foreground mb-6" data-testid="text-cta-description">
                Whether you're a beauty brand looking to validate your products or a beauty enthusiast wanting to discover new K-beauty gems, VeriCrew is your platform.
              </p>
              <Button 
                size="lg" 
                onClick={handleLogin}
                className="bg-secondary text-secondary-foreground hover:opacity-90"
                data-testid="button-join-now"
              >
                Join Now
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
