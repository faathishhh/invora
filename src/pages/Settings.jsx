import { useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useData } from "../context/DataContext";
import toast from "react-hot-toast";
import {
  Building2,
  Upload,
  Save,
  CreditCard,
  FileText,
  Image as ImageIcon,
} from "lucide-react";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  website: "",
  taxNumber: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifscCode: "",
  upiId: "",
  paymentTerms: "",
  footer: "",
};

const Section = ({ icon: Icon, title, description, children }) => (
  <section className="overflow-hidden rounded-[24px] border border-[#E9E7E0] bg-white">
    <div className="flex items-start gap-4 border-b border-[#ECEAE3] px-6 py-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5F1E9] text-[#8E744F]">
        <Icon size={20} strokeWidth={1.7} />
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B49A72]">Configuration</p>
        <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">{title}</h2>
        <p className="mt-1 text-sm text-[#77786F]">{description}</p>
      </div>
    </div>
    <div className="grid gap-5 p-6 sm:grid-cols-2">{children}</div>
  </section>
);

const Field = ({ label, name, placeholder, type = "text", full = false, formData, handleChange }) => (
  <div className={full ? "sm:col-span-2" : ""}>
    <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]" htmlFor={name}>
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
  const { company, updateCompany } = useData();

  const [formData, setFormData] = useState(() => ({
    ...initialForm,
    ...company,
  }));

  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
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
      setFormData((prev) => ({ ...prev, logo: reader.result }));
      toast.success("Logo uploaded. Save changes to apply it.");
    };
    reader.onerror = () => {
      toast.error("Unable to upload logo.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSave = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Business name is required.");
      return;
    }

    setSaving(true);
    try {
      updateCompany(formData);
      toast.success("Business settings saved successfully.");
    } catch (error) {
      console.error(error);
      toast.error("Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logo: "" }));
    toast.success("Logo removed. Save changes to apply.");
  };

  const resetChanges = () => {
    setFormData({ ...initialForm, ...company });
    toast.success("Changes reset.");
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="border-b border-[#E9E7E0] pb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B49A72]">Workspace preferences</p>
          <h2 className="mt-3 font-display text-4xl tracking-[-0.03em] text-[#171916]">Settings</h2>
          <p className="mt-3 text-sm leading-7 text-[#77786F]">
            Shape your business profile and the details that appear on every invoice.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <section className="rounded-[24px] border border-[#E9E7E0] bg-white p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5F1E9] text-[#8E744F]">
                <ImageIcon size={20} strokeWidth={1.7} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B49A72]">Branding</p>
                <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-[#171916]">Business logo</h2>
                <p className="mt-1 text-sm text-[#77786F]">Your logo will appear on invoices and documents.</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#D8D2C6] bg-[#FAF9F6]">
                {formData.logo ? (
                  <img src={formData.logo} alt="Business logo" className="h-full w-full object-contain p-2" />
                ) : (
                  <Building2 size={30} className="text-[#B49A72]" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#20231F] px-5 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916]">
                    <Upload size={16} />
                    Upload logo
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {formData.logo && (
                    <button type="button" onClick={handleRemoveLogo} className="text-sm font-medium text-[#A45D52] hover:text-[#8F4A40]">
                      Remove
                    </button>
                  )}
                </div>
                <p className="mt-3 text-[12px] text-[#8A8A82]">PNG, JPG, SVG or WebP. Maximum size 5 MB.</p>
              </div>
            </div>
          </section>

          <Section icon={Building2} title="Business information" description="Your official business details.">
            <Field label="Business name *" name="name" placeholder="Your business name" formData={formData} handleChange={handleChange} />
            <Field label="Business email" name="email" type="email" placeholder="hello@yourbusiness.com" formData={formData} handleChange={handleChange} />
            <Field label="Phone number" name="phone" placeholder="+91 98765 43210" formData={formData} handleChange={handleChange} />
            <Field label="Website" name="website" placeholder="www.yourbusiness.com" formData={formData} handleChange={handleChange} />
            <Field label="Tax / GST number" name="taxNumber" placeholder="Enter GSTIN or tax number" formData={formData} handleChange={handleChange} />
            <Field label="Business address" name="address" placeholder="Street, City, State, PIN" full formData={formData} handleChange={handleChange} />
          </Section>

          <Section icon={CreditCard} title="Bank & payment information" description="Payment details displayed on your invoices.">
            <Field label="Bank name" name="bankName" placeholder="Enter bank name" formData={formData} handleChange={handleChange} />
            <Field label="Account holder name" name="accountName" placeholder="Account holder name" formData={formData} handleChange={handleChange} />
            <Field label="Account number" name="accountNumber" placeholder="Enter account number" formData={formData} handleChange={handleChange} />
            <Field label="IFSC code" name="ifscCode" placeholder="Enter IFSC code" formData={formData} handleChange={handleChange} />
            <Field label="UPI ID" name="upiId" placeholder="yourname@upi" full formData={formData} handleChange={handleChange} />
          </Section>

          <Section icon={FileText} title="Invoice preferences" description="Customize the messages shown on your invoices.">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]" htmlFor="paymentTerms">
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
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A7A72]" htmlFor="footer">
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
              className="rounded-full border border-[#E4E1D8] bg-white px-6 py-3 text-sm font-medium text-[#66675F] transition hover:bg-[#FAFAF8]"
            >
              Reset changes
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20231F] px-7 py-3 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916] disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save settings"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default Settings;
