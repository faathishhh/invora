
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import toast from "react-hot-toast";
import {
  Building2,
  Upload,
  Save,
  CreditCard,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
} from "lucide-react";

import {
  useBusinessSettings,
  useUpdateBusinessSettings,
} from "../features/business/hooks/useBusinessSettings";

import type { BusinessSettings } from "../features/business/types/business.types";

interface SectionProps {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  description: string;
  children: React.ReactNode;
}

interface FieldProps {
  label: string;
  name: keyof CompanySettings;
  placeholder?: string;
  type?: string;
  full?: boolean;
  formData: CompanySettings;
  handleChange: (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
}

type CompanySettings = BusinessSettings;

const initialForm: CompanySettings = {
  name: "INVORA",
  email: "",
  phone: "",
  address: "",
  website: "",
  taxNumber: "",
  logo: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifscCode: "",
  upiId: "",
  paymentTerms: "",
  footer: "",
};

const Section = ({
  icon: Icon,
  title,
  description,
  children,
}: SectionProps) => (
  <section className="overflow-hidden rounded-[24px] border border-[#E9E7E0] bg-white">
    <div className="flex items-start gap-4 border-b border-[#ECEAE3] px-6 py-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5F1E9] text-[#8E744F]">
        <Icon size={20} strokeWidth={1.7} />
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B49A72]">
          Configuration
        </p>

        <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
          {title}
        </h2>

        <p className="mt-1 text-sm text-[#77786F]">{description}</p>
      </div>
    </div>

    <div className="grid gap-5 p-6 sm:grid-cols-2">{children}</div>
  </section>
);

const Field = ({
  label,
  name,
  placeholder,
  type = "text",
  full = false,
  formData,
  handleChange,
}: FieldProps) => (
  <div className={full ? "sm:col-span-2" : ""}>
    <label
      className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]"
      htmlFor={name}
    >
      {label}
    </label>

    <input
      id={name}
      name={name}
      type={type}
      value={formData[name] ?? ""}
      onChange={handleChange}
      placeholder={placeholder}
      className="w-full rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 py-3 text-[13px] text-[#171916] outline-none transition placeholder:text-[#A8A7A0] focus:border-[#B49A72] focus:bg-white"
    />
  </div>
);

function Settings() {
  const settingsQuery = useBusinessSettings();
  const updateSettings = useUpdateBusinessSettings();

  const company = settingsQuery.data;

  const [formData, setFormData] = useState<CompanySettings>(initialForm);

  useEffect(() => {
    if (company) {
      setFormData({
        ...initialForm,
        ...company,
      });
    }
  }, [company]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogoUpload = (
    e: ChangeEvent<HTMLInputElement>
  ): void => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/svg+xml",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a PNG, JPG, SVG or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") return;

      setFormData((prev) => ({
        ...prev,
        logo: reader.result as string,
      }));

      toast.success("Logo uploaded. Save changes to apply it.");
    };

    reader.onerror = () => {
      toast.error("Unable to upload logo. Please try again.");
    };

    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoveLogo = (): void => {
    setFormData((prev) => ({
      ...prev,
      logo: "",
    }));

    toast.success("Logo removed. Save changes to apply.");
  };

  const handleSave = async (
    e: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Business name is required.");
      return;
    }

    if (
      formData.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
    ) {
      toast.error("Please enter a valid business email.");
      return;
    }

    const updatedData: CompanySettings = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      website: formData.website.trim(),
      taxNumber: formData.taxNumber.trim(),
      bankName: formData.bankName.trim(),
      accountName: formData.accountName.trim(),
      accountNumber: formData.accountNumber.trim(),
      ifscCode: formData.ifscCode.trim().toUpperCase(),
      upiId: formData.upiId.trim(),
      paymentTerms: formData.paymentTerms.trim(),
      footer: formData.footer.trim(),
    };

    try {
      await updateSettings.mutateAsync(updatedData);

      setFormData(updatedData);
      toast.success("Business settings saved successfully.");
    } catch (error: unknown) {
      console.error("Settings save error:", error);
      toast.error("Unable to save settings. Please try again.");
    }
  };

  const resetChanges = (): void => {
    setFormData({
      ...initialForm,
      ...(company || {}),
    });

    toast.success("Changes reset to saved settings.");
  };

  if (settingsQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#E9E7E0] border-t-[#B49A72]" />
            <p className="mt-4 text-sm text-[#77786F]">
              Loading business settings...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (settingsQuery.isError) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-5xl rounded-[24px] border border-[#E9E7E0] bg-white p-8 text-center">
          <h2 className="font-display text-2xl text-[#171916]">
            Unable to load settings
          </h2>

          <p className="mt-2 text-sm text-[#77786F]">
            Please check your backend connection and try again.
          </p>

          <button
            type="button"
            onClick={() => settingsQuery.refetch()}
            className="mt-5 rounded-full bg-[#20231F] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#171916]"
          >
            Try again
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="border-b border-[#E9E7E0] pb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B49A72]">
            Workspace preferences
          </p>

          <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916]">
            Settings
          </h2>

          <p className="mt-3 text-sm leading-7 text-[#77786F]">
            Shape your business profile and the details that appear on every
            invoice.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <section className="rounded-[24px] border border-[#E9E7E0] bg-white p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5F1E9] text-[#8E744F]">
                <ImageIcon size={20} strokeWidth={1.7} />
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B49A72]">
                  Branding
                </p>

                <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">
                  Business logo
                </h2>

                <p className="mt-1 text-sm text-[#77786F]">
                  Your logo will appear on invoices and documents.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#D8D2C6] bg-[#FAF9F6]">
                {formData.logo ? (
                  <img
                    src={formData.logo}
                    alt="Business logo preview"
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <Building2
                    size={30}
                    strokeWidth={1.5}
                    className="text-[#B49A72]"
                  />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916]">
                    <Upload size={16} />
                    Upload logo

                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>

                  {formData.logo && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-2 rounded-full border border-[#E9E7E0] px-4 py-3 text-sm font-medium text-[#A45D52] transition hover:bg-[#FAF5F3]"
                    >
                      <Trash2 size={15} />
                      Remove
                    </button>
                  )}
                </div>

                <p className="mt-3 text-[12px] text-[#8A8A82]">
                  PNG, JPG, SVG or WebP. Maximum size 5 MB.
                </p>
              </div>
            </div>
          </section>

          <Section
            icon={Building2}
            title="Business information"
            description="Your official business details."
          >
            <Field
              label="Business name *"
              name="name"
              placeholder="Your business name"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Business email"
              name="email"
              type="email"
              placeholder="hello@yourbusiness.com"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Phone number"
              name="phone"
              type="tel"
              placeholder="+91 98765 43210"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Website"
              name="website"
              placeholder="www.yourbusiness.com"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Tax / GST number"
              name="taxNumber"
              placeholder="Enter GSTIN or tax number"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Business address"
              name="address"
              placeholder="Street, City, State, PIN"
              full
              formData={formData}
              handleChange={handleChange}
            />
          </Section>

          <Section
            icon={CreditCard}
            title="Bank & payment information"
            description="Payment details displayed on your invoices."
          >
            <Field
              label="Bank name"
              name="bankName"
              placeholder="Enter bank name"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Account holder name"
              name="accountName"
              placeholder="Account holder name"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="Account number"
              name="accountNumber"
              placeholder="Enter account number"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="IFSC code"
              name="ifscCode"
              placeholder="Enter IFSC code"
              formData={formData}
              handleChange={handleChange}
            />

            <Field
              label="UPI ID"
              name="upiId"
              placeholder="yourname@upi"
              full
              formData={formData}
              handleChange={handleChange}
            />
          </Section>

          <Section
            icon={FileText}
            title="Invoice preferences"
            description="Customize the messages shown on your invoices."
          >
            <div className="sm:col-span-2">
              <label
                className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]"
                htmlFor="paymentTerms"
              >
                Default payment terms
              </label>

              <textarea
                id="paymentTerms"
                name="paymentTerms"
                rows={3}
                value={formData.paymentTerms ?? ""}
                onChange={handleChange}
                placeholder="Payment is due within the specified due date."
                className="w-full resize-none rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 py-3 text-[13px] text-[#171916] outline-none transition placeholder:text-[#A8A7A0] focus:border-[#B49A72] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]"
                htmlFor="footer"
              >
                Invoice footer message
              </label>

              <textarea
                id="footer"
                name="footer"
                rows={3}
                value={formData.footer ?? ""}
                onChange={handleChange}
                placeholder="Thank you for your business."
                className="w-full resize-none rounded-xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 py-3 text-[13px] text-[#171916] outline-none transition placeholder:text-[#A8A7A0] focus:border-[#B49A72] focus:bg-white"
              />
            </div>
          </Section>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#E9E7E0] pt-6 sm:flex-row">
            <button
              type="button"
              onClick={resetChanges}
              disabled={updateSettings.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E4E1D8] bg-white px-6 py-3 text-sm font-medium text-[#66675F] transition hover:bg-[#FAFAF8] disabled:opacity-50"
            >
              <RotateCcw size={15} />
              Reset changes
            </button>

            <button
              type="submit"
              disabled={updateSettings.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-7 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} />
              {updateSettings.isPending ? "Saving..." : "Save settings"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default Settings;
