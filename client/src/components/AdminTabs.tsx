import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { User, Product, Review } from "@shared/schema";

export default function AdminTabs() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("crew");
  const [filters, setFilters] = useState({ country: "all", skinType: "all" });
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedCrewMembers, setSelectedCrewMembers] = useState<string[]>([]);

  // Fetch data
  const { data: crewMembers = [], isLoading: crewLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/crew-members", filters],
    retry: false,
  });

  // Get unique countries from crew members for filter
  const uniqueCountries = crewMembers ? 
    Array.from(new Set(crewMembers.map((member: User) => member.country).filter(Boolean))).sort() : [];

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
    retry: false,
  });

  const { data: submissionResults = [], isLoading: resultsLoading } = useQuery<Review[]>({
    queryKey: ["/api/admin/submission-results"],
    retry: false,
  });

  // Mutations
  const assignmentMutation = useMutation({
    mutationFn: async (data: { campaignId: string; userIds: string[] }) => {
      return await apiRequest("POST", "/api/admin/campaign-assignments", data);
    },
    onSuccess: () => {
      toast({
        title: t('msg.assignmentSuccess.title', 'Success'),
        description: t('msg.assignmentSuccess.desc', 'Campaign assignments created successfully!'),
      });
      setSelectedProduct("");
      setSelectedCrewMembers([]);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', 'Unauthorized'),
          description: t('msg.unauthorized.desc', 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.assignmentFailed.title', 'Assignment Error'),
        description: t('msg.assignmentFailed.desc', 'Failed to create campaign assignments.'),
        variant: "destructive",
      });
    },
  });

  const handleCrewMemberSelect = (memberId: string) => {
    setSelectedCrewMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleAssignCampaign = () => {
    if (!selectedProduct || selectedCrewMembers.length === 0) {
      toast({
        title: t('msg.selectionRequired.title', 'Selection Required'),
        description: t('msg.selectionRequired.desc', 'Please select a product and at least one crew member.'),
        variant: "destructive",
      });
      return;
    }

    assignmentMutation.mutate({
      campaignId: selectedProduct,
      userIds: selectedCrewMembers,
    });
  };

  const TabButton = ({ tabId, label, isActive, onClick }: any) => (
    <button
      onClick={() => onClick(tabId)}
      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
        isActive
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
      data-testid={`tab-${tabId}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      {/* Tab Navigation */}
      <div className="border-b border-border mb-8">
        <nav className="flex space-x-8">
          <TabButton 
            tabId="crew" 
            label="Crew Management" 
            isActive={activeTab === "crew"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="products" 
            label="Product Management" 
            isActive={activeTab === "products"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="assignments" 
            label="Campaign Assignments" 
            isActive={activeTab === "assignments"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="results" 
            label="Submission Results" 
            isActive={activeTab === "results"} 
            onClick={setActiveTab} 
          />
        </nav>
      </div>

      {/* Crew Management Tab */}
      {activeTab === "crew" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-crew-title">
                Crew Members
              </h2>
              <div className="flex items-center space-x-4">
                <Select onValueChange={(value) => setFilters(prev => ({ ...prev, country: value }))}>
                  <SelectTrigger className="w-40" data-testid="select-country">
                    <SelectValue placeholder="All Countries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Countries</SelectItem>
                    {uniqueCountries.filter((country): country is string => country !== null).map((country: string) => (
                      <SelectItem key={country} value={country}>{country}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select onValueChange={(value) => setFilters(prev => ({ ...prev, skinType: value }))}>
                  <SelectTrigger className="w-40" data-testid="select-skin-type">
                    <SelectValue placeholder="All Skin Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Skin Types</SelectItem>
                    <SelectItem value="dry">Dry</SelectItem>
                    <SelectItem value="oily">Oily</SelectItem>
                    <SelectItem value="combination">Combination</SelectItem>
                    <SelectItem value="sensitive">Sensitive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            {crewLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Member
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Skin Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Concerns
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {crewMembers && crewMembers.length > 0 ? (
                    crewMembers.map((member: any) => (
                      <tr key={member.id} className="hover:bg-muted/25" data-testid={`crew-member-${member.id}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-4">
                              <span className="text-sm font-medium text-primary" data-testid={`member-initials-${member.id}`}>
                                {member.firstName?.[0]}{member.lastName?.[0]}
                              </span>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-foreground" data-testid={`member-name-${member.id}`}>
                                {member.firstName} {member.lastName}
                              </div>
                              <div className="text-sm text-muted-foreground" data-testid={`member-email-${member.id}`}>
                                {member.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground" data-testid={`member-location-${member.id}`}>
                          {member.city}, {member.state}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent" data-testid={`member-skin-type-${member.id}`}>
                            {member.skinType}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground" data-testid={`member-concerns-${member.id}`}>
                          {member.skinConcerns?.join(", ") || "None"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground" data-testid="text-no-crew-members">
                        No crew members found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      )}

      {/* Product Management Tab */}
      {activeTab === "products" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-products-title">
                Beauty Products
              </h2>
              <Button className="bg-primary text-primary-foreground" data-testid="button-add-product">
                <i className="fas fa-plus mr-2"></i>Add Product
              </Button>
            </div>
          </div>
          <div className="p-6">
            {productsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-muted/25">
                    <Skeleton className="h-48 w-full" />
                    <div className="p-4 space-y-3">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product: any) => (
                  <Card key={product.id} className="bg-muted/25 hover:shadow-md transition-shadow" data-testid={`product-card-${product.id}`}>
                    <div className="h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                      <i className="fas fa-box text-6xl text-muted-foreground"></i>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground mb-2" data-testid={`product-name-${product.id}`}>
                        {product.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`product-description-${product.id}`}>
                        {product.description || "No description available"}
                      </p>
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-primary/20 text-primary" data-testid={`product-category-${product.id}`}>
                          {product.category}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8" data-testid="text-no-products">
                <p className="text-muted-foreground">No products found</p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Campaign Assignments Tab */}
      {activeTab === "assignments" && (
        <Card>
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-assignments-title">
              Manual Campaign Assignment
            </h2>
            <p className="text-muted-foreground mt-1">Select products and assign them to suitable crew members</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Product Selection */}
              <div>
                <h3 className="font-medium text-foreground mb-4" data-testid="text-select-product">
                  Select Product
                </h3>
                <div className="space-y-3">
                  {products && products.length > 0 ? (
                    products.map((product: any) => (
                      <label 
                        key={product.id}
                        className="flex items-center p-4 border border-input rounded-lg cursor-pointer hover:bg-muted/25"
                        data-testid={`product-option-${product.id}`}
                      >
                        <input
                          type="radio"
                          name="selectedProduct"
                          value={product.id}
                          checked={selectedProduct === product.id}
                          onChange={(e) => setSelectedProduct(e.target.value)}
                          className="mr-4"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-foreground" data-testid={`product-option-name-${product.id}`}>
                            {product.name}
                          </div>
                          <div className="text-sm text-muted-foreground" data-testid={`product-option-description-${product.id}`}>
                            {product.description || "Beauty product for testing"}
                          </div>
                        </div>
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-primary/20 text-primary">
                          {product.category}
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-4" data-testid="text-no-products-assignment">
                      No products available
                    </p>
                  )}
                </div>
              </div>

              {/* Crew Member Selection */}
              <div>
                <h3 className="font-medium text-foreground mb-4" data-testid="text-select-crew">
                  Assign to Crew Members
                </h3>
                <div className="space-y-3">
                  {crewMembers && crewMembers.length > 0 ? (
                    crewMembers.map((member: any) => (
                      <label 
                        key={member.id}
                        className="flex items-center p-4 border border-input rounded-lg cursor-pointer hover:bg-muted/25"
                        data-testid={`crew-option-${member.id}`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCrewMembers.includes(member.id)}
                          onChange={() => handleCrewMemberSelect(member.id)}
                          className="mr-4"
                        />
                        <div className="flex-1">
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center mr-3">
                              <span className="text-xs font-medium text-primary">
                                {member.firstName?.[0]}{member.lastName?.[0]}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium text-foreground" data-testid={`crew-option-name-${member.id}`}>
                                {member.firstName} {member.lastName}
                              </div>
                              <div className="text-sm text-muted-foreground" data-testid={`crew-option-details-${member.id}`}>
                                {member.city}, {member.state} • {member.skinType} skin
                              </div>
                            </div>
                          </div>
                        </div>
                      </label>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-4" data-testid="text-no-crew-assignment">
                      No crew members available
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-border">
              <Button
                onClick={handleAssignCampaign}
                disabled={assignmentMutation.isPending || !selectedProduct || selectedCrewMembers.length === 0}
                className="bg-primary text-primary-foreground"
                data-testid="button-assign-campaign"
              >
                {assignmentMutation.isPending ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Assigning...
                  </>
                ) : (
                  <>
                    <i className="fas fa-paper-plane mr-2"></i>
                    Assign Campaign
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Submission Results Tab */}
      {activeTab === "results" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-results-title">
                Submission Results
              </h2>
              <Button variant="outline" data-testid="button-export-results">
                <i className="fas fa-download mr-2"></i>Export Report
              </Button>
            </div>
          </div>
          <div className="p-6">
            {resultsLoading ? (
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <Skeleton className="h-10 w-10 rounded-full mr-4" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                      <Skeleton className="h-6 w-20" />
                    </div>
                    <Skeleton className="h-16 w-full" />
                  </Card>
                ))}
              </div>
            ) : submissionResults && submissionResults.length > 0 ? (
              <div className="space-y-6">
                {submissionResults.map((review: any) => (
                  <Card key={review.id} className="p-6" data-testid={`review-card-${review.id}`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-4">
                          <span className="text-sm font-medium text-primary">
                            R
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground" data-testid={`review-title-${review.id}`}>
                            Product Review
                          </h3>
                          <p className="text-sm text-muted-foreground">Submitted review</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center mb-1">
                          {[...Array(5)].map((_, i) => (
                            <i 
                              key={i}
                              className={`fas fa-star text-sm ${
                                i < review.overallRating ? "text-yellow-400" : "text-gray-300"
                              }`}
                              data-testid={`star-${review.id}-${i}`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <h4 className="font-medium text-foreground mb-2">Review Summary</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`review-text-${review.id}`}>
                        {review.overallReview || "No detailed review provided"}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <div className="flex items-center space-x-4">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent">
                          Completed
                        </span>
                        <span className="text-sm text-muted-foreground">
                          Rating: {review.overallRating}/5
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <Button variant="ghost" size="sm" data-testid={`button-view-review-${review.id}`}>
                          View Full Review
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8" data-testid="text-no-results">
                <p className="text-muted-foreground">No submission results found</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
