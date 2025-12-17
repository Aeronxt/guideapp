"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/UnifiedAuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBottomNav } from "@/contexts/BottomNavContext";
import { Tables } from "@/integrations/supabase/types";
import { MobileClientCustomersView } from "./MobileClientCustomersView";
import { Plus, Users } from "lucide-react";

type ClientCustomer = Tables<"clientcustomers">;

type CustomerPayload = {
  name: string;
  email?: string;
  phone?: string;
};

const AddCustomerModal = ({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (payload: CustomerPayload) => void;
}) => {
  const [formData, setFormData] = useState<CustomerPayload>({
    name: "",
    email: "",
    phone: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        style={{ zIndex: 12000 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 28, mass: 0.9 }}
        className="fixed bottom-0 left-0 right-0 rounded-t-3xl bg-white dark:bg-gray-900 p-6 shadow-2xl"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 24px)", zIndex: 12010 }}
      >
        <div className="mx-auto w-full max-w-xl">
          {/* Drag handle */}
          <div className="flex justify-center pb-4">
            <div className="h-1.5 w-12 rounded-full bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Customer</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Create a new customer entry for this brand.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Name
              </label>
              <input
                required
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Customer name"
                className="w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="customer@email.com"
                className="w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Phone
              </label>
              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Phone number"
                className="w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
            </div>
            <div className="pt-6 space-y-3">
              <button
                type="submit"
                className="w-full rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Add Customer
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full border border-gray-300 dark:border-gray-700 px-5 py-3 text-sm font-semibold text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800/80"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export function ClientCustomersManagement() {
  const { brand } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const { setHideBottomNav } = useBottomNav();

  const [customers, setCustomers] = useState<Partial<ClientCustomer>[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    if (brand?.id) {
      fetchCustomers();
    }
  }, [brand?.id]);

  // Hide the bottom nav while the add-customer sheet is open
  useEffect(() => {
    setHideBottomNav(isAddModalOpen);
    return () => setHideBottomNav(false);
  }, [isAddModalOpen, setHideBottomNav]);

  const fetchCustomers = async () => {
    if (!brand?.id) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("clientcustomers")
      .select("*")
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error fetching customers",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setCustomers(data || []);
    }
    setLoading(false);
  };

  const handleAddCustomer = async (payload: CustomerPayload) => {
    if (!brand?.id) {
      toast({
        title: "Brand not found",
        description: "Please select a brand before adding customers.",
        variant: "destructive",
      });
      return;
    }

    const { name, email, phone } = payload;
    const { data, error } = await supabase
      .from("clientcustomers")
      .insert({
        customer_name: name.trim(),
        email_address: email?.trim() || null,
        phone_number: phone?.trim() || null,
        brand_id: brand.id,
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Unable to add customer",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setCustomers((prev) => [data, ...prev]);
      toast({ title: "Customer added" });
      setIsAddModalOpen(false);
    }
  };

  const handleDeleteCustomer = async (customer: Partial<ClientCustomer>) => {
    if (!customer.id || !brand?.id) return;
    const confirmation = confirm(
      `Remove ${customer.customer_name || "this customer"}?`
    );
    if (!confirmation) return;

    const { error } = await supabase
      .from("clientcustomers")
      .delete()
      .eq("id", customer.id)
      .eq("brand_id", brand.id);

    if (error) {
      toast({
        title: "Unable to remove customer",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setCustomers((prev) =>
        prev.filter((entry) => entry.id !== customer.id)
      );
      toast({ title: "Customer removed" });
    }
  };

  if (isMobile) {
    return (
      <>
        <MobileClientCustomersView
          customers={customers}
          loading={loading}
          onAdd={() => setIsAddModalOpen(true)}
          onDelete={handleDeleteCustomer}
        />
        {isAddModalOpen && (
          <AddCustomerModal
            onClose={() => setIsAddModalOpen(false)}
            onAdd={handleAddCustomer}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Client Customers
            </h1>
            <p className="text-gray-600">
              Manage your customer list for this brand.
            </p>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center rounded-full bg-blue-600 px-4 py-2 text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={16} className="mr-2" />
            Add Customer
          </button>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-gray-600">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <Users className="mb-3 h-10 w-10 text-gray-400" />
            <p className="text-gray-700">No customers yet.</p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Add your first customer
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {customers.map((customer) => (
              <div
                key={customer.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-lg font-semibold text-gray-900">
                      {customer.customer_name || "No name"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {customer.email_address || "No email"}
                    </p>
                    {customer.phone_number && (
                      <p className="mt-1 text-sm text-gray-500">
                        {customer.phone_number}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteCustomer(customer)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <p className="mt-4 text-xs text-gray-400">
                  Joined{" "}
                  {customer.created_at
                    ? new Date(customer.created_at).toLocaleDateString()
                    : "Unknown"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAddModalOpen && (
        <AddCustomerModal
          onClose={() => setIsAddModalOpen(false)}
          onAdd={handleAddCustomer}
        />
      )}
    </div>
  );
}

export default ClientCustomersManagement;





