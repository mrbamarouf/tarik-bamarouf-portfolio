import serviceBrandWebsites from "@/assets/services/brand-websites.webp";
import serviceBusinessWebsites from "@/assets/services/business-websites.webp";
import serviceDesignDevelopment from "@/assets/services/design-development.webp";
import serviceEcommerceStores from "@/assets/services/ecommerce-stores.webp";

export const serviceVisuals = [
  { image: serviceBrandWebsites, position: "52% 44%" },
  { image: serviceBusinessWebsites, position: "50% 48%" },
  { image: serviceEcommerceStores, position: "50% 44%" },
  { image: serviceDesignDevelopment, position: "center" },
] as const;

const credentialDocuments = {
  freelancingCertificate: "/documents/freelancing-practitioner-certificate-public.pdf",
  freelanceIdCard: "/documents/freelance-id-card-public.pdf",
  productiveFamiliesCertificate: "/documents/productive-families-certificate-public.pdf",
} as const;

export const professionalCredentialsCopy = {
  en: {
    label: "CREDENTIALS",
    title: "Professional Credentials",
    numberLabel: "Number",
    certificateNumberLabel: "Certificate Number",
    activityLabel: "Activity",
    issueLabel: "Issue Date",
    expiryLabel: "Expiry",
    items: [
      {
        title: "Freelancing Practitioner Certificate",
        numberLabel: "Number",
        number: "FL-257468096",
        activity: "Website Designer & Hosting Services",
        issue: "24 July 2026",
        expiry: "24 July 2027",
        actions: [
          {
            label: "View Document",
            href: credentialDocuments.freelancingCertificate,
            tone: "primary",
            ariaLabel: "View Freelancing Practitioner Certificate",
          },
        ],
      },
      {
        title: "Freelance ID Card",
        numberLabel: "Number",
        number: "FL-257468096",
        activity: "Website Designer & Hosting Services",
        issue: "",
        expiry: "24 July 2027",
        actions: [
          {
            label: "View Document",
            href: credentialDocuments.freelanceIdCard,
            tone: "primary",
            ariaLabel: "View Freelance ID Card",
          },
        ],
      },
      {
        title: "Productive Families Certificate",
        numberLabel: "Certificate Number",
        number: "2670408",
        activity: "Website Design & Hosting Services",
        issue: "24 July 2026",
        expiry: "24 July 2029",
        actions: [
          {
            label: "View Document",
            href: credentialDocuments.productiveFamiliesCertificate,
            tone: "primary",
            ariaLabel: "View Productive Families Certificate",
          },
        ],
      },
    ],
  },
  ar: {
    label: "الاعتمادات",
    title: "الاعتمادات المهنية",
    numberLabel: "الرقم",
    certificateNumberLabel: "رقم الوثيقة",
    activityLabel: "النشاط",
    issueLabel: "تاريخ الإصدار",
    expiryLabel: "تاريخ الانتهاء",
    items: [
      {
        title: "وثيقة ممارس حر",
        numberLabel: "الرقم",
        number: "FL-257468096",
        activity: "مصمم المواقع الإلكترونية وخدمات الاستضافة",
        issue: "24 July 2026",
        expiry: "24 July 2027",
        actions: [
          {
            label: "عرض الوثيقة",
            href: credentialDocuments.freelancingCertificate,
            tone: "primary",
            ariaLabel: "عرض وثيقة ممارس حر",
          },
        ],
      },
      {
        title: "البطاقة التعريفية للعمل الحر",
        numberLabel: "الرقم",
        number: "FL-257468096",
        activity: "مصمم المواقع الإلكترونية وخدمات الاستضافة",
        issue: "",
        expiry: "24 July 2027",
        actions: [
          {
            label: "عرض البطاقة",
            href: credentialDocuments.freelanceIdCard,
            tone: "primary",
            ariaLabel: "عرض البطاقة التعريفية للعمل الحر",
          },
        ],
      },
      {
        title: "شهادة أسرة منتجة",
        numberLabel: "رقم الوثيقة",
        number: "2670408",
        activity: "تصميم المواقع الإلكترونية وخدمات الاستضافة",
        issue: "24 July 2026",
        expiry: "24 July 2029",
        actions: [
          {
            label: "عرض الوثيقة",
            href: credentialDocuments.productiveFamiliesCertificate,
            tone: "primary",
            ariaLabel: "عرض شهادة أسرة منتجة",
          },
        ],
      },
    ],
  },
} as const;
