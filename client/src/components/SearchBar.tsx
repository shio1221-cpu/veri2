import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, Filter } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";

export interface SearchFilters {
  query?: string;
  brand?: string;
  region?: string;
  skinType?: string;
  status?: string;
  category?: string;
}

interface SearchBarProps {
  onSearch: (filters: SearchFilters) => void;
  className?: string;
  showAdvancedFilters?: boolean;
}

// Static arrays moved inside component to access t() function

function SearchBar({ onSearch, className = "", showAdvancedFilters = true }: SearchBarProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedSkinType, setSelectedSkinType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // Fetch brands for the dropdown
  const { data: brands = [] } = useQuery<string[]>({
    queryKey: ["/api/brands"],
    retry: false,
  });

  // Dynamic arrays using t() function calls
  const regions = [
    { value: "all", label: t('search.filter.allRegions', {}, 'All Regions') },
    { value: "korea", label: t('search.filter.korea', {}, 'Korea') },
    { value: "asia", label: t('search.filter.asiaPacific', {}, 'Asia Pacific') },
    { value: "global", label: t('search.filter.global', {}, 'Global') },
    { value: "north-america", label: t('search.filter.northAmerica', {}, 'North America') },
    { value: "europe", label: t('search.filter.europe', {}, 'Europe') },
  ];

  const skinTypes = [
    { value: "all", label: t('search.filter.allSkinTypes', {}, 'All Skin Types') },
    { value: "dry", label: t('search.filter.dry', {}, 'Dry') },
    { value: "oily", label: t('search.filter.oily', {}, 'Oily') },
    { value: "combination", label: t('search.filter.combination', {}, 'Combination') },
    { value: "normal", label: t('search.filter.normal', {}, 'Normal') },
    { value: "sensitive", label: t('search.filter.sensitive', {}, 'Sensitive') },
  ];

  const statuses = [
    { value: "all", label: t('search.filter.allCampaigns', {}, 'All Campaigns') },
    { value: "active", label: t('search.filter.active', {}, 'Active') },
    { value: "upcoming", label: t('search.filter.upcoming', {}, 'Upcoming') },
    { value: "paused", label: t('search.filter.paused', {}, 'Paused') },
    { value: "completed", label: t('search.filter.completed', {}, 'Completed') },
  ];

  const categories = [
    { value: "all", label: t('search.filter.allCategories', {}, 'All Categories') },
    { value: "skincare", label: t('search.filter.skincare', {}, 'Skincare') },
    { value: "makeup", label: t('search.filter.makeup', {}, 'Makeup') },
  ];

  const handleSearch = () => {
    const filters: SearchFilters = {
      query: searchQuery || undefined,
      brand: selectedBrand !== "all" ? selectedBrand : undefined,
      region: selectedRegion !== "all" ? selectedRegion : undefined,
      skinType: selectedSkinType !== "all" ? selectedSkinType : undefined,
      status: selectedStatus !== "all" ? selectedStatus : undefined,
      category: selectedCategory !== "all" ? selectedCategory : undefined,
    };
    
    onSearch(filters);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedBrand("all");
    setSelectedRegion("all");
    setSelectedSkinType("all");
    setSelectedStatus("all");
    setSelectedCategory("all");
    onSearch({});
  };

  const activeFiltersCount = [
    selectedBrand !== "all",
    selectedRegion !== "all", 
    selectedSkinType !== "all",
    selectedStatus !== "all",
    selectedCategory !== "all",
  ].filter(Boolean).length;

  const hasActiveFilters = searchQuery || activeFiltersCount > 0;

  return (
    <Card className={`w-full ${className}`}>
      <CardContent className="p-6">
        {/* Main Search Row */}
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              type="text"
              placeholder={t('search.placeholder.main', {}, 'Search campaigns, brands, or products...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="pl-10 pr-4 h-12 text-base"
              data-testid="input-search-campaigns"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap lg:flex-nowrap gap-2 lg:gap-3">
            {/* Brand Filter */}
            <Select value={selectedBrand} onValueChange={setSelectedBrand}>
              <SelectTrigger className="w-full lg:w-40 h-12" data-testid="select-brand-filter">
                <SelectValue placeholder={t('search.filter.brandPlaceholder', {}, 'Brand')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('search.filter.allBrands', {}, 'All Brands')}</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand} value={brand}>
                    {brand}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Region Filter */}
            <Select value={selectedRegion} onValueChange={setSelectedRegion}>
              <SelectTrigger className="w-full lg:w-40 h-12" data-testid="select-region-filter">
                <SelectValue placeholder={t('search.filter.regionPlaceholder', {}, 'Region')} />
              </SelectTrigger>
              <SelectContent>
                {regions.map((region) => (
                  <SelectItem key={region.value} value={region.value}>
                    {region.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Advanced Filters Toggle */}
            {showAdvancedFilters && (
              <Collapsible open={showFilters} onOpenChange={setShowFilters}>
                <CollapsibleTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="h-12 px-4 relative"
                    data-testid="button-toggle-filters"
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    {t('search.label.filters', {}, 'Filters')}
                    {activeFiltersCount > 0 && (
                      <Badge 
                        variant="secondary" 
                        className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                        data-testid="badge-active-filters-count"
                      >
                        {activeFiltersCount}
                      </Badge>
                    )}
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            )}

            {/* Search Button */}
            <Button 
              onClick={handleSearch}
              className="h-12 px-6 bg-primary text-primary-foreground"
              data-testid="button-search"
            >
              <Search className="h-4 w-4 lg:mr-2" />
              <span className="hidden lg:inline">{t('search.label.search', {}, 'Search')}</span>
            </Button>

            {/* Clear Button */}
            {hasActiveFilters && (
              <Button 
                variant="ghost" 
                onClick={handleClearFilters}
                className="h-12 px-4 text-muted-foreground"
                data-testid="button-clear-filters"
              >
                <X className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">{t('search.label.clear', {}, 'Clear')}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <Collapsible open={showFilters} onOpenChange={setShowFilters}>
            <CollapsibleContent className="space-y-4">
              <Separator className="my-4" />
              
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* Skin Type Filter */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t('search.label.skinType', {}, 'Skin Type')}</label>
                  <Select value={selectedSkinType} onValueChange={setSelectedSkinType}>
                    <SelectTrigger data-testid="select-skin-type-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {skinTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t('search.label.status', {}, 'Status')}</label>
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger data-testid="select-status-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Category Filter */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t('search.label.category', {}, 'Category')}</label>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger data-testid="select-category-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Active Filters Display */}
              {hasActiveFilters && (
                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {searchQuery && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-search-query">
                        {t('search.badge.search', {}, 'Search')}: {searchQuery}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSearchQuery("")}
                        />
                      </Badge>
                    )}
                    {selectedBrand !== "all" && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-brand-filter">
                        {t('search.badge.brand', {}, 'Brand')}: {selectedBrand}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSelectedBrand("all")}
                        />
                      </Badge>
                    )}
                    {selectedRegion !== "all" && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-region-filter">
                        {t('search.badge.region', {}, 'Region')}: {regions.find(r => r.value === selectedRegion)?.label}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSelectedRegion("all")}
                        />
                      </Badge>
                    )}
                    {selectedSkinType !== "all" && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-skin-type-filter">
                        {t('search.badge.skin', {}, 'Skin')}: {skinTypes.find(s => s.value === selectedSkinType)?.label}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSelectedSkinType("all")}
                        />
                      </Badge>
                    )}
                    {selectedStatus !== "all" && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-status-filter">
                        {t('search.badge.status', {}, 'Status')}: {statuses.find(s => s.value === selectedStatus)?.label}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSelectedStatus("all")}
                        />
                      </Badge>
                    )}
                    {selectedCategory !== "all" && (
                      <Badge variant="secondary" className="text-sm" data-testid="badge-category-filter">
                        {t('search.badge.category', {}, 'Category')}: {categories.find(c => c.value === selectedCategory)?.label}
                        <X 
                          className="h-3 w-3 ml-2 cursor-pointer" 
                          onClick={() => setSelectedCategory("all")}
                        />
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}

export default SearchBar;