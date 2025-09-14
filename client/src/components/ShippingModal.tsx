import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { shippingAddressSchema, type ShippingAddress } from "@shared/schema";

interface ShippingModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignmentId: string | null;
}

export default function ShippingModal({ isOpen, onClose, assignmentId }: ShippingModalProps) {
  const { toast } = useToast();
  const { t } = useTranslation();

  const form = useForm<ShippingAddress>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: {
      fullName: "",
      streetAddress: "",
      city: "",
      state: "",
      zipCode: "",
    },
  });

  const shippingMutation = useMutation({
    mutationFn: async (shippingData: ShippingAddress) => {
      return await apiRequest("POST", "/api/crew/shipping-address", {
        assignmentId,
        address: shippingData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crew/campaigns"] });
      toast({
        title: t('msg.addressConfirmed.title', {}, 'Address Confirmed'),
        description: t('msg.addressConfirmed.desc', {}, 'Your shipping address has been confirmed successfully!'),
      });
      form.reset();
      onClose();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.addressFailed.title', {}, 'Address Error'),
        description: t('msg.addressFailed.desc', {}, 'Failed to confirm shipping address. Please try again.'),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ShippingAddress) => {
    if (!assignmentId) {
      toast({
        title: t('msg.noAssignment.title', {}, 'Error'),
        description: t('msg.noAssignment.desc', {}, 'No assignment selected'),
        variant: "destructive",
      });
      return;
    }
    shippingMutation.mutate(data);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" data-testid="shipping-modal-overlay">
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose}></div>
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <div className="bg-card rounded-lg shadow-xl max-w-md w-full" data-testid="shipping-modal-content">
          <div className="p-6 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground" data-testid="text-modal-title">
              {t('shipping.modal.title', {}, 'Confirm Shipping Address')}
            </h3>
            <p className="text-sm text-muted-foreground mt-1" data-testid="text-modal-description">
              {t('shipping.modal.description', {}, 'Please confirm your shipping address for product delivery')}
            </p>
          </div>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div>
              <Label htmlFor="fullName" data-testid="label-full-name">
                {t('shipping.form.fullName', {}, 'Full Name')}
              </Label>
              <Input
                id="fullName"
                {...form.register("fullName")}
                placeholder={t('shipping.form.enterFullName', {}, 'Enter your full name')}
                className="mt-1"
                data-testid="input-full-name"
              />
              {form.formState.errors.fullName && (
                <p className="text-destructive text-sm mt-1" data-testid="error-full-name">
                  {form.formState.errors.fullName.message}
                </p>
              )}
            </div>
            
            <div>
              <Label htmlFor="streetAddress" data-testid="label-street-address">
                {t('shipping.form.streetAddress', {}, 'Street Address')}
              </Label>
              <Input
                id="streetAddress"
                {...form.register("streetAddress")}
                placeholder={t('shipping.form.streetPlaceholder', {}, '123 Main Street')}
                className="mt-1"
                data-testid="input-street-address"
              />
              {form.formState.errors.streetAddress && (
                <p className="text-destructive text-sm mt-1" data-testid="error-street-address">
                  {form.formState.errors.streetAddress.message}
                </p>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city" data-testid="label-city">
                  {t('shipping.form.cityLabel', {}, 'City')}
                </Label>
                <Input
                  id="city"
                  {...form.register("city")}
                  placeholder={t('shipping.form.cityPlaceholder', {}, 'City')}
                  className="mt-1"
                  data-testid="input-city"
                />
                {form.formState.errors.city && (
                  <p className="text-destructive text-sm mt-1" data-testid="error-city">
                    {form.formState.errors.city.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="state" data-testid="label-state">
                  {t('shipping.form.stateLabel', {}, 'State')}
                </Label>
                <Input
                  id="state"
                  {...form.register("state")}
                  placeholder={t('shipping.form.statePlaceholder', {}, 'State')}
                  className="mt-1"
                  data-testid="input-state"
                />
                {form.formState.errors.state && (
                  <p className="text-destructive text-sm mt-1" data-testid="error-state">
                    {form.formState.errors.state.message}
                  </p>
                )}
              </div>
            </div>
            
            <div>
              <Label htmlFor="zipCode" data-testid="label-zip-code">
                {t('shipping.form.zipCode', {}, 'Zip Code')}
              </Label>
              <Input
                id="zipCode"
                {...form.register("zipCode")}
                placeholder={t('shipping.form.zipPlaceholder', {}, '90210')}
                className="mt-1"
                data-testid="input-zip-code"
              />
              {form.formState.errors.zipCode && (
                <p className="text-destructive text-sm mt-1" data-testid="error-zip-code">
                  {form.formState.errors.zipCode.message}
                </p>
              )}
            </div>
            
            <div className="flex space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={shippingMutation.isPending}
                data-testid="button-cancel"
              >
                {t('common.cancel', {}, 'Cancel')}
              </Button>
              <Button
                type="submit"
                disabled={shippingMutation.isPending}
                className="flex-1 bg-primary text-primary-foreground"
                data-testid="button-confirm"
              >
                {shippingMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t('shipping.actions.confirming', {}, 'Confirming...')}
                  </>
                ) : (
                  t('shipping.buttons.confirmAddress', {}, 'Confirm Address')
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
